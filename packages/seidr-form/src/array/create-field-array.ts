import type { ArrayPath, FieldArrayHandle, FormInstance } from "../types.js";
import { ensureArrayStore } from "./ensure-array-store.js";

/**
 * Registers or retrieves a tracked array field handle yielding stable key/index pairs
 * for Seidr `List` rendering.
 *
 * @template {Record<string, unknown>} TInput
 * @template TOutput
 * @template {ArrayPath<TInput>} const P
 * @param {FormInstance<TInput, TOutput>} form - Parent form instance
 * @param {P} path - Tuple path to an array field
 * @returns {FieldArrayHandle<P>} Array handle with reactive `items`
 */
export const createFieldArray = <TInput extends Record<string, unknown>, TOutput, const P extends ArrayPath<TInput>>(
  form: FormInstance<TInput, TOutput>,
  path: P,
): FieldArrayHandle<P> => {
  const arrayStore = ensureArrayStore(form, path);
  return {
    path,
    items: arrayStore.items.as((list) => list),
  };
};
