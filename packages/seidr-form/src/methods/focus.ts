import { INTERNAL } from "../constants.js";
import { focusFieldStore, pathKey } from "../internal/index.js";
import type { FieldPath, FormInstance } from "../types.js";

/**
 * Focuses the DOM element associated with the field at `path`.
 *
 * @template {Record<string, unknown>} TInput
 * @template TOutput
 * @template {FieldPath<TInput>} const P
 * @param {FormInstance<TInput, TOutput>} form - Form instance
 * @param {P} path - Field path tuple
 * @returns {boolean} True when an element received focus
 */
export const focus = <TInput extends Record<string, unknown>, TOutput, const P extends FieldPath<TInput>>(
  form: FormInstance<TInput, TOutput>,
  path: P,
): boolean => {
  const fieldStore = form[INTERNAL].fieldStores.get(pathKey(path));
  return fieldStore ? focusFieldStore(fieldStore) : false;
};
