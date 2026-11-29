import {
  $,
  composeRefs,
  isRef,
  onUnmounted,
  type Ref,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_NUMBER_FIELD, DATA_PART_INPUT } from "../constants.js";
import { combineARIADescribedBy, combineARIALabelledBy, extractARIAProps } from "../utils/aria.js";
import { composeEventHandlers } from "../utils/events.js";
import { mapReactive, toARIABool } from "../utils/reactive.js";
import type { NumberFieldInputProps } from "./types.js";
import { isUndef } from "@fimbul-works/hvat";

/**
 * NumberFieldInput is the interactive text input with WAI-ARIA spinbutton attributes.
 */
export function NumberFieldInput<T extends keyof SeidrElementTagNameMap = "input">(
  props: NumberFieldInputProps<T> = {} as NumberFieldInputProps<T>,
): SeidrElementTagNameMap[T] {
  const {
    as = "input" as T,
    instance: nf,
    id: customId,
    type = "text",
    inputMode = "decimal",
    autocomplete = "off",
    autocorrect = "off",
    spellcheck = false,
    ref: userRef,
    oninput,
    onkeydown,
    onwheel,
    onblur,
    dataComponent = DATA_COMPONENT_NUMBER_FIELD,
    dataPart = DATA_PART_INPUT,
    ...rawRest
  } = props;

  if (!nf) {
    throw new SeidrError("NumberFieldInput requires an instance coordinator");
  }

  const [aria, rest] = extractARIAProps(rawRest);

  const effectiveId = customId ?? nf.formControl.fieldId;
  if (!isUndef(customId)) {
    onUnmounted(nf.formControl.registerField(customId));
  }

  const effectiveARIALabelledBy = combineARIALabelledBy({
    ariaLabelledBy: aria.ariaLabelledBy,
    ariaLabel: aria.ariaLabel,
    internalLabelId: nf.formControl.labelId,
    fieldId: effectiveId,
  });

  const effectiveARIADescribedBy = combineARIADescribedBy({
    ariaDescribedBy: aria.ariaDescribedBy,
    internalDescribedBy: nf.formControl.ariaDescribedBy,
  });

  let composedRef: Ref<HTMLInputElement> = nf.inputRef;
  if (isRef<HTMLInputElement>(userRef)) {
    composedRef = composeRefs<HTMLInputElement>(nf.inputRef, userRef);
    onUnmounted(() => {
      nf.inputRef(null);
      userRef(null);
    });
  }
  const effectiveRef = composedRef as unknown as Ref<SeidrElementTagNameMap[T]>;

  const handleInput = composeEventHandlers<InputEvent>(oninput, nf.handleInput, { checkDefaultPrevented: true });
  const handleKeyDown = composeEventHandlers<KeyboardEvent>(onkeydown, nf.handleKeyDown, {
    checkDefaultPrevented: true,
  });
  const handleWheel = composeEventHandlers<WheelEvent>(onwheel, nf.handleWheel, { checkDefaultPrevented: true });
  const handleBlur = composeEventHandlers<FocusEvent>(onblur, nf.handleBlur, { checkDefaultPrevented: true });

  const ariaValueNow = mapReactive(nf.rawValue, (r): `${number}` | undefined =>
    !Number.isNaN(r) ? `${r}` : undefined,
  );
  const ariaValueMin: `${number}` | undefined = Number.isFinite(nf.minValue) ? `${nf.minValue}` : undefined;
  const ariaValueMax: `${number}` | undefined = Number.isFinite(nf.maxValue) ? `${nf.maxValue}` : undefined;
  const ariaValueText = mapReactive(nf.textValue, (t) => (t !== "" ? t : undefined));

  return $<T>(as, {
    ...rest,
    ...nf.dataset,
    type,
    inputMode,
    autocomplete,
    autocorrect,
    spellcheck,
    role: "spinbutton",
    id: effectiveId,
    ref: effectiveRef,
    value: nf.value,
    ariaValueNow,
    ...(!isUndef(ariaValueMin) ? { ariaValueMin } : {}),
    ...(!isUndef(ariaValueMax) ? { ariaValueMax } : {}),
    ariaValueText,
    ariaRequired: toARIABool(nf.formControl.isRequired),
    ariaDisabled: toARIABool(nf.formControl.isDisabled),
    ariaReadOnly: toARIABool(nf.formControl.isReadOnly),
    ariaInvalid: toARIABool(nf.formControl.isInvalid),
    ariaLabelledBy: effectiveARIALabelledBy,
    ariaDescribedBy: effectiveARIADescribedBy,
    ...(!isUndef(aria.ariaLabel) ? { ariaLabel: aria.ariaLabel } : {}),
    ...(!isUndef(aria.ariaErrorMessage) ? { ariaErrorMessage: aria.ariaErrorMessage } : {}),
    disabled: nf.formControl.isDisabled,
    readOnly: nf.formControl.isReadOnly,
    required: nf.formControl.isRequired,
    dataComponent,
    dataPart,
    oninput: handleInput,
    onkeydown: handleKeyDown,
    onwheel: handleWheel,
    onblur: handleBlur,
  } as SeidrElementProps<T>);
}
