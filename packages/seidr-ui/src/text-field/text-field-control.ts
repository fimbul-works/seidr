import { isUndef } from "@fimbul-works/hvat";
import {
  composeRefs,
  inClient,
  isRef,
  isValue,
  onUnmounted,
  type ReactiveValue,
  type Ref,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_TEXT_FIELD } from "../constants.js";
import { combineARIADescribedBy, combineARIALabelledBy, extractARIAProps } from "../utils/aria.js";
import { composeEventHandlers } from "../utils/events.js";
import { orReactive, toARIABool, toDataAttr } from "../utils/reactive.js";
import type { TextFieldInputProps, TextFieldTextAreaProps, UseTextFieldResult } from "./types.js";

export type TextFieldControlPropsInput<T extends keyof SeidrElementTagNameMap> =
  | Omit<TextFieldInputProps<T>, "as" | "type">
  | Omit<TextFieldTextAreaProps<T>, "as" | "autoResize" | "submitOnEnter" | "onkeydown">;

export interface BuildTextFieldControlPropsConfig<
  T extends keyof SeidrElementTagNameMap,
  E extends HTMLInputElement | HTMLTextAreaElement,
> {
  componentName: string;
  defaultDataPart: string;
  getRef: (tf: UseTextFieldResult) => Ref<E>;
  props: TextFieldControlPropsInput<T>;
}

export interface BuiltTextFieldControlResult<T extends keyof SeidrElementTagNameMap> {
  tf: UseTextFieldResult;
  effectiveValue: ReactiveValue<string>;
  elementProps: SeidrElementProps<T>;
}

/**
 * Shared internal builder for TextFieldInput and TextFieldTextArea props.
 * Handles custom ID registration, ARIA merging, local disabled/readOnly/required
 * synchronization, ref composition, and input event handling.
 */
export function buildTextFieldControlProps<
  T extends keyof SeidrElementTagNameMap,
  E extends HTMLInputElement | HTMLTextAreaElement,
>(config: BuildTextFieldControlPropsConfig<T, E>): BuiltTextFieldControlResult<T> {
  const { componentName, defaultDataPart, getRef, props } = config;

  const {
    instance: tf,
    id: customId,
    name,
    value,
    required,
    disabled,
    readOnly,
    readonly,
    ref: userRef,
    oninput,
    dataComponent = DATA_COMPONENT_TEXT_FIELD,
    dataPart = defaultDataPart,
    ...rawRest
  } = props;

  if (!tf) {
    throw new SeidrError(`${componentName} requires an instance coordinator`);
  }

  const [aria, rest] = extractARIAProps(rawRest);

  const effectiveId = customId ?? tf.formControl.fieldId;
  if (!isUndef(customId)) {
    onUnmounted(tf.formControl.registerField(customId));
  }

  const effectiveARIALabelledBy = combineARIALabelledBy({
    ariaLabelledBy: aria.ariaLabelledBy,
    ariaLabel: aria.ariaLabel,
    internalLabelId: tf.formControl.labelId,
    fieldId: effectiveId,
  });

  const effectiveARIADescribedBy = combineARIADescribedBy({
    ariaDescribedBy: aria.ariaDescribedBy,
    internalDescribedBy: tf.formControl.ariaDescribedBy,
  });

  const localReadOnly = readOnly ?? readonly;
  const effectiveRequired = !isUndef(required)
    ? orReactive(tf.formControl.isRequired, required)
    : tf.formControl.isRequired;
  const effectiveDisabled = !isUndef(disabled)
    ? orReactive(tf.formControl.isDisabled, disabled)
    : tf.formControl.isDisabled;
  const effectiveReadOnly = !isUndef(localReadOnly)
    ? orReactive(tf.formControl.isReadOnly, localReadOnly)
    : tf.formControl.isReadOnly;

  const effectiveValue: ReactiveValue<string> = value ?? tf.value;

  const internalRef = getRef(tf);
  const composedRef = isRef<E>(userRef) ? composeRefs<E>(internalRef, userRef) : internalRef;
  const effectiveRef = composedRef as unknown as Ref<SeidrElementTagNameMap[T]>;

  if (!isUndef(value) && value !== tf.value) {
    inClient(() => {
      if (isValue<string>(value)) {
        value.watch((next) => {
          const el = internalRef();
          if (el && el.value !== next) {
            el.value = next;
          }
        });
      }
      internalRef.bind((el) => {
        if (el) {
          const current = unwrapValue(value) ?? "";
          if (el.value !== current) {
            el.value = current;
          }
        }
      });
    });
  }

  const handleInternalInput = (e: Event) => {
    const target = e.target as HTMLInputElement | HTMLTextAreaElement | null;
    if (!target) return;

    if (unwrapValue(effectiveDisabled) || unwrapValue(effectiveReadOnly)) {
      target.value = !isUndef(value) ? (unwrapValue(value) as string) : tf.getValue();
      return;
    }

    tf.onInput(e);

    if (!isUndef(value) && value !== tf.value && isValue<string>(value) && !value.isDerived) {
      value(target.value);
    }
  };

  const userOnInput = oninput === tf.onInput ? undefined : oninput;
  const handleInput = composeEventHandlers<InputEvent>(userOnInput, handleInternalInput, {
    checkDefaultPrevented: true,
  });

  const elementProps = {
    ...rest,
    ...tf.dataset,
    dataRequired: toDataAttr(effectiveRequired),
    dataDisabled: toDataAttr(effectiveDisabled),
    dataReadonly: toDataAttr(effectiveReadOnly),
    id: effectiveId,
    name: name ?? tf.formControl.name,
    value: effectiveValue,
    required: effectiveRequired,
    disabled: effectiveDisabled,
    readOnly: effectiveReadOnly,
    ref: effectiveRef,
    oninput: handleInput,
    ariaInvalid: toARIABool(tf.formControl.isInvalid),
    ariaRequired: toARIABool(effectiveRequired),
    ariaDisabled: toARIABool(effectiveDisabled),
    ariaReadOnly: toARIABool(effectiveReadOnly),
    ariaLabelledBy: effectiveARIALabelledBy,
    ariaDescribedBy: effectiveARIADescribedBy,
    ariaLabel: aria.ariaLabel,
    ariaErrorMessage: aria.ariaErrorMessage,
    dataComponent,
    dataPart,
  } as SeidrElementProps<T>;

  return { tf, effectiveValue, elementProps };
}
