import { INTERNAL } from "../constants.js";
import { getAtPath, pathKey } from "../internal/index.js";
import type { FieldPath, FieldPathValue, FormInstance } from "../types.js";

/**
 * Reads the current value at tuple `path`.
 *
 * @template {Record<string, unknown>} TInput
 * @template TOutput
 * @template {FieldPath<TInput>} const P
 * @param {FormInstance<TInput, TOutput>} form - Form instance
 * @param {P} path - Field path tuple
 * @returns {FieldPathValue<TInput, P>} Current value at `path`
 */
export const getValue = <TInput extends Record<string, unknown>, TOutput, const P extends FieldPath<TInput>>(
  form: FormInstance<TInput, TOutput>,
  path: P,
): FieldPathValue<TInput, P> => {
  const store = form[INTERNAL];
  const fieldStore = store.fieldStores.get(pathKey(path));
  return (fieldStore ? fieldStore.state().value : getAtPath(store.values, path)) as FieldPathValue<TInput, P>;
};
