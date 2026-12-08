import { isArr } from "@fimbul-works/hvat";
import { INTERNAL } from "../constants.js";
import { createScopedValue, getAtPath, pathKey } from "../internal/index.js";
import type { FieldArrayEntry, FormInstance, FormPath, InternalArrayStore, InternalFormStore } from "../types.js";

/**
 * Ensures an `InternalArrayStore` exists for `path` on `form` and initializes its key entries.
 *
 * @template {Record<string, unknown>} TInput
 * @template TOutput
 * @param {FormInstance<TInput, TOutput>} form - Form instance
 * @param {FormPath} path - Tuple path to an array field
 * @returns {InternalArrayStore} Tracked internal array store
 */
export const ensureArrayStore = <TInput extends Record<string, unknown>, TOutput>(
  form: FormInstance<TInput, TOutput>,
  path: FormPath,
): InternalArrayStore => {
  const store = form[INTERNAL];
  const key = pathKey(path);
  let arrayStore = store.arrayStores.get(key);
  if (!arrayStore) {
    const raw = getAtPath(store.values, path);
    const len = isArr(raw) ? raw.length : 0;
    let nextId = 1;
    const entries: FieldArrayEntry[] = Array.from({ length: len }, (_, index) => ({
      key: `${key}:${nextId++}`,
      index,
    }));
    arrayStore = {
      path,
      key,
      items: createScopedValue(store as InternalFormStore<Record<string, unknown>, unknown>, entries),
      nextId,
    };
    store.arrayStores.set(key, arrayStore);
  }
  return arrayStore;
};
