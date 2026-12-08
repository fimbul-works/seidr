import { INTERNAL } from "../constants.js";
import type { FieldValidationTrigger, FormInstance, InternalFieldStore } from "../types.js";
import { validateFieldStore } from "./validate-field-store.js";

/**
 * Triggers validation when `trigger` matches the active validation or revalidation mode.
 *
 * @template {Record<string, unknown>} TInput
 * @template TOutput
 * @param {FormInstance<TInput, TOutput>} form - Form instance
 * @param {InternalFieldStore<unknown>} fieldStore - Target field store
 * @param {FieldValidationTrigger} trigger - Event trigger
 * @param {boolean} [isDiscreteControl=false] - Whether change came from checkbox/radio/select control
 */
export const validateIfRequired = <TInput extends Record<string, unknown>, TOutput>(
  form: FormInstance<TInput, TOutput>,
  fieldStore: InternalFieldStore<unknown>,
  trigger: FieldValidationTrigger,
  isDiscreteControl = false,
): void => {
  const store = form[INTERNAL];
  const initialMode = fieldStore.validateOn ?? store.validateOn;
  const revalMode = fieldStore.revalidateOn ?? store.revalidateOn;
  const useReval = initialMode === "submit" ? store.state().isSubmitted : fieldStore.state().errors.length > 0;
  const activeMode = useReval ? revalMode : initialMode;

  if (activeMode === trigger || (isDiscreteControl && trigger === "change" && activeMode === "input")) {
    validateFieldStore(form, fieldStore);
  }
};
