import { isUndef } from "@fimbul-works/hvat";
import {
  $,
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
import { DATA_COMPONENT_PASSWORD_FIELD, DATA_PART_INPUT } from "../constants.js";
import { combineARIADescribedBy, combineARIALabelledBy, extractARIAProps } from "../utils/aria.js";
import { composeEventHandlers } from "../utils/events.js";
import { combineReactive, orReactive, toARIABool, toDataAttr } from "../utils/reactive.js";
import type { PasswordFieldInputProps } from "./types.js";

/**
 * PasswordFieldInput subcomponent that dynamically switches between `type="password"`
 * and `type="text"` without remounting the DOM input node.
 */
export function PasswordFieldInput<T extends keyof SeidrElementTagNameMap = "input">(
  props: PasswordFieldInputProps<T> = {} as PasswordFieldInputProps<T>,
): SeidrElementTagNameMap[T] {
  const {
    as = "input" as T,
    instance: pf,
    id: customId,
    name,
    value,
    required,
    disabled,
    readOnly,
    readonly,
    autocomplete,
    autoComplete,
    autocapitalize,
    autoCapitalize,
    spellcheck,
    spellCheck,
    ref: userRef,
    oninput,
    dataComponent = DATA_COMPONENT_PASSWORD_FIELD,
    dataPart = DATA_PART_INPUT,
    ...rawRest
  } = props;

  if (!pf) {
    throw new SeidrError("PasswordFieldInput requires an instance coordinator");
  }

  const [aria, rest] = extractARIAProps(rawRest);

  const effectiveId = customId ?? pf.formControl.fieldId;
  if (!isUndef(customId)) {
    onUnmounted(pf.formControl.registerField(customId));
  }

  const effectiveARIALabelledBy = combineARIALabelledBy({
    ariaLabelledBy: aria.ariaLabelledBy,
    ariaLabel: aria.ariaLabel,
    internalLabelId: pf.formControl.labelId,
    fieldId: effectiveId,
  });

  const effectiveARIADescribedBy = combineARIADescribedBy({
    ariaDescribedBy: aria.ariaDescribedBy,
    internalDescribedBy: pf.formControl.ariaDescribedBy,
  });

  const localReadOnly = readOnly ?? readonly;
  const effectiveRequired = !isUndef(required)
    ? orReactive(pf.formControl.isRequired, required)
    : pf.formControl.isRequired;
  const effectiveDisabled = !isUndef(disabled)
    ? orReactive(pf.formControl.isDisabled, disabled)
    : pf.formControl.isDisabled;
  const effectiveReadOnly = !isUndef(localReadOnly)
    ? orReactive(pf.formControl.isReadOnly, localReadOnly)
    : pf.formControl.isReadOnly;

  const effectiveType = !isUndef(localReadOnly)
    ? combineReactive([pf.inputType, effectiveReadOnly], () =>
        unwrapValue(effectiveReadOnly) ? "password" : unwrapValue(pf.inputType),
      )
    : pf.inputType;

  const effectiveValue: ReactiveValue<string> = value ?? pf.value;

  const composedRef = isRef<HTMLInputElement>(userRef)
    ? composeRefs<HTMLInputElement>(pf.inputRef, userRef)
    : pf.inputRef;
  const effectiveRef = composedRef as unknown as Ref<SeidrElementTagNameMap[T]>;

  if (!isUndef(value) && value !== pf.value) {
    inClient(() => {
      if (isValue<string>(value)) {
        value.watch((next) => {
          const el = pf.inputRef();
          if (el && el.value !== next) {
            el.value = next;
          }
        });
      }
      pf.inputRef.bind((el) => {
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
    const target = e.target as HTMLInputElement | null;
    if (!target) return;

    if (unwrapValue(effectiveDisabled) || unwrapValue(effectiveReadOnly)) {
      target.value = !isUndef(value) ? (unwrapValue(value) as string) : pf.getValue();
      return;
    }

    pf.onInput(e);

    if (!isUndef(value) && value !== pf.value && isValue<string>(value) && !value.isDerived) {
      value(target.value);
    }
  };

  const userOnInput = oninput === pf.onInput ? undefined : oninput;
  const handleInput = composeEventHandlers<InputEvent>(userOnInput, handleInternalInput, {
    checkDefaultPrevented: true,
  });

  return $<T>(as, {
    ...rest,
    ...pf.dataset,
    type: effectiveType,
    autocomplete: autocomplete ?? autoComplete ?? "current-password",
    autocapitalize: autocapitalize ?? autoCapitalize ?? "none",
    spellcheck: spellcheck ?? spellCheck ?? false,
    dataRequired: toDataAttr(effectiveRequired),
    dataDisabled: toDataAttr(effectiveDisabled),
    dataReadonly: toDataAttr(effectiveReadOnly),
    id: effectiveId,
    name: name ?? pf.formControl.name,
    value: effectiveValue,
    required: effectiveRequired,
    disabled: effectiveDisabled,
    readOnly: effectiveReadOnly,
    ref: effectiveRef,
    oninput: handleInput,
    ariaInvalid: toARIABool(pf.formControl.isInvalid),
    ariaRequired: toARIABool(effectiveRequired),
    ariaDisabled: toARIABool(effectiveDisabled),
    ariaReadOnly: toARIABool(effectiveReadOnly),
    ariaLabelledBy: effectiveARIALabelledBy,
    ariaDescribedBy: effectiveARIADescribedBy,
    ariaLabel: aria.ariaLabel,
    ariaErrorMessage: aria.ariaErrorMessage,
    dataComponent,
    dataPart,
  } as SeidrElementProps<T>);
}
