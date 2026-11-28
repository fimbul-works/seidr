import { isTruthy } from "@fimbul-works/hvat";
import {
  type CleanupFunction,
  createValue,
  type DerivedValue,
  isObservable,
  isValue,
  mergeValues,
  type ObservableValue,
  type ReactiveValue,
  type SeidrElementProps,
  unwrapValue,
  useId,
  type Value,
} from "@fimbul-works/seidr";
import { deriveId, toARIABool, toDataAttr } from "../utils/reactive.js";
import type { FormControlDataSet, UseFormControlOptions, UseFormControlResult, ValidationState } from "./types.js";

const toObservableBool = (val: ReactiveValue<boolean> | undefined): ObservableValue<boolean> =>
  isValue<boolean>(val) ? val : createValue(Boolean(val), { hydrate: false, readOnly: true });

const createSlotIdRegistrar =
  (target: Value<string | undefined>, selfRef?: ObservableValue<string>) =>
  (newId: ReactiveValue<string> | ObservableValue<string | undefined>): CleanupFunction => {
    if (selfRef && newId === selfRef) {
      return () => {};
    }
    if (isObservable<string | undefined>(newId)) {
      const unbind = newId.bind((val) => {
        target(val);
      });
      return () => {
        unbind();
        target(undefined);
      };
    }
    target(newId);
    return () => {
      target(undefined);
    };
  };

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
  const id: DerivedValue<string> = mergeValues(() => unwrapValue(rawId), {
    parents: isObservable(rawId) ? [rawId] : [],
  });

  const name: DerivedValue<string | undefined> = mergeValues<string | undefined>(() => unwrapValue(providedName), {
    parents: isObservable(providedName) ? [providedName] : [],
  });

  const validationState: ObservableValue<ValidationState | undefined> = isValue<ValidationState | undefined>(
    providedValidationState,
  )
    ? providedValidationState
    : createValue<ValidationState | undefined>(providedValidationState, { hydrate: false, readOnly: true });
  const isInvalid = validationState.as((s: ValidationState | undefined) => s === "invalid");
  const isValid = validationState.as((s: ValidationState | undefined) => s === "valid");

  const isRequired = toObservableBool(required);
  const isDisabled = toObservableBool(disabled);
  const isReadOnly = toObservableBool(readOnly);

  const defaultFieldId = providedFieldId ?? deriveId(rawId, "field");
  const customFieldId = createValue<string | undefined>(undefined);
  const fieldId = mergeValues(() => customFieldId() ?? unwrapValue(defaultFieldId), {
    parents: [customFieldId, defaultFieldId],
  });

  const labelId = createValue<string | undefined>(undefined);
  const descriptionId = createValue<string | undefined>(undefined);
  const errorMessageId = createValue<string | undefined>(undefined);

  const registerLabel = createSlotIdRegistrar(labelId);
  const registerField = createSlotIdRegistrar(customFieldId, fieldId);
  const registerDescription = createSlotIdRegistrar(descriptionId);
  const registerErrorMessage = createSlotIdRegistrar(errorMessageId);

  const ariaDescribedBy = mergeValues(
    () => {
      const parts = [descriptionId(), isInvalid() && errorMessageId()].filter(isTruthy);
      return parts.length > 0 ? parts.join(" ") : undefined;
    },
    { parents: [descriptionId, isInvalid, errorMessageId] },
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
