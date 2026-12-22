import { isTruthy, isUndef } from "@fimbul-works/hvat";
import {
  createValue,
  type DerivedValue,
  isValue,
  mergeValues,
  type ReactiveValue,
  type SeidrElementProps,
  unwrapValue,
  useId,
} from "@fimbul-works/seidr";
import { deriveId, mapReactive, toARIABool, toDataAttr, toReadOnlyReactive } from "../utils/reactive.js";
import { createSlotIdRegistrar } from "../utils/slot-id.js";
import type { FormControlDataSet, UseFormControlOptions, UseFormControlResult, ValidationState } from "./types.js";

/**
 * Headless hook that provides state management, accessibility coordination,
 * and ARIA wiring for a form control.
 */
export function useFormControl(options: UseFormControlOptions = {}): UseFormControlResult {
  const {
    id: providedId,
    name: providedName,
    validationState: providedValidationState,
    required,
    disabled,
    readOnly,
    fieldId: providedFieldId,
  } = options;

  const rawId: ReactiveValue<string> = providedId ?? useId("FormControl");
  const id: ReactiveValue<string> = toReadOnlyReactive(rawId);

  const name: ReactiveValue<string | undefined> = isUndef(providedName) ? undefined : toReadOnlyReactive(providedName);

  const validationState: ReactiveValue<ValidationState | undefined> = toReadOnlyReactive(providedValidationState);
  const isInvalid: ReactiveValue<boolean> = mapReactive(validationState, (s) => s === "invalid");
  const isValid: ReactiveValue<boolean> = mapReactive(validationState, (s) => s === "valid");

  const isRequired: ReactiveValue<boolean> = isUndef(required) ? false : mapReactive(required, Boolean);
  const isDisabled: ReactiveValue<boolean> = isUndef(disabled) ? false : mapReactive(disabled, Boolean);
  const isReadOnly: ReactiveValue<boolean> = isUndef(readOnly) ? false : mapReactive(readOnly, Boolean);

  const defaultFieldId = providedFieldId ?? deriveId(rawId, "field");
  const customFieldId = createValue<string | undefined>(undefined);
  const fieldId: DerivedValue<string> = isValue(defaultFieldId)
    ? mergeValues(() => customFieldId() ?? defaultFieldId(), {
        parents: [customFieldId, defaultFieldId],
      })
    : customFieldId.as((custom) => custom ?? defaultFieldId);

  const labelId = createValue<string | undefined>(undefined);
  const descriptionId = createValue<string | undefined>(undefined);
  const errorMessageId = createValue<string | undefined>(undefined);

  const registerLabel = createSlotIdRegistrar(labelId);
  const registerField = createSlotIdRegistrar(customFieldId, { selfRef: fieldId });
  const registerDescription = createSlotIdRegistrar(descriptionId);
  const registerErrorMessage = createSlotIdRegistrar(errorMessageId);

  const ariaDescribedBy = mergeValues(
    () => {
      const parts = [descriptionId(), unwrapValue(isInvalid) && errorMessageId()].filter(isTruthy);
      return parts.length > 0 ? parts.join(" ") : undefined;
    },
    { parents: isValue(isInvalid) ? [descriptionId, isInvalid, errorMessageId] : [descriptionId, errorMessageId] },
  );

  const dataset: FormControlDataSet = {
    dataValid: toDataAttr(isValid),
    dataInvalid: toDataAttr(isInvalid),
    dataRequired: toDataAttr(isRequired),
    dataDisabled: toDataAttr(isDisabled),
    dataReadonly: toDataAttr(isReadOnly),
  };

  const fieldProps: SeidrElementProps<"input"> = {
    id: fieldId,
    name,
    required: isRequired,
    disabled: isDisabled,
    readOnly: isReadOnly,
    ariaInvalid: toARIABool(isInvalid),
    ariaRequired: toARIABool(isRequired),
    ariaDisabled: toARIABool(isDisabled),
    ariaReadOnly: toARIABool(isReadOnly),
    ariaLabelledBy: labelId,
    ariaDescribedBy,
    ...dataset,
  };

  return {
    id,
    name,
    validationState,
    isInvalid,
    isValid,
    isRequired,
    isDisabled,
    isReadOnly,
    fieldId,
    labelId,
    descriptionId,
    errorMessageId,
    registerLabel,
    registerField,
    registerDescription,
    registerErrorMessage,
    ariaLabelledBy: labelId,
    ariaDescribedBy,
    dataset,
    fieldProps,
  };
}
