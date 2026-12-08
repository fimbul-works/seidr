import { INTERNAL } from "../constants.js";
import { buildFormErrors, errorsEqual } from "../internal/index.js";
import type { FormInstance } from "../types.js";

/**
 * Programmatically sets or clears root form errors.
 *
 * @template {Record<string, unknown>} TInput
 * @template TOutput
 * @param {FormInstance<TInput, TOutput>} form - Form instance
 * @param {string[]} errors - Root error messages (`[]` to clear)
 */
export const setFormErrors = <TInput extends Record<string, unknown>, TOutput>(
  form: FormInstance<TInput, TOutput>,
  errors: string[],
): void => {
  const store = form[INTERNAL];
  const copy = [...errors];
  if (!errorsEqual(store.rootErrors, copy)) {
    store.rootErrors = copy;
    const cur = store.state();
    store.state({ ...cur, errors: buildFormErrors(store.rootErrors, store.pendingErrors) });
  }
};
