import { isArr, isNum } from "@fimbul-works/hvat";
import { INTERNAL } from "../constants.js";
import { getAtPath, setAtPath } from "../internal/index.js";
import type { FormInstance, FormPath } from "../types.js";

/**
 * Reads the current array values at `path`, incorporating live registered field values.
 *
 * @template {Record<string, unknown>} TInput
 * @template TOutput
 * @template TItem
 * @param {FormInstance<TInput, TOutput>} form - Form instance
 * @param {FormPath} path - Tuple path to an array field
 * @returns {TItem[]} Current array items
 */
export const readCurrentArray = <TInput extends Record<string, unknown>, TOutput, TItem>(
  form: FormInstance<TInput, TOutput>,
  path: FormPath,
): TItem[] => {
  const store = form[INTERNAL];
  const raw = getAtPath(store.values, path);
  const items = isArr(raw) ? [...raw] : [];
  for (const fieldStore of store.fieldStores.values()) {
    if (fieldStore.path.length > path.length && isNum(fieldStore.path[path.length])) {
      let samePrefix = true;
      for (let i = 0; i < path.length; i++) {
        if (fieldStore.path[i] !== path[i]) {
          samePrefix = false;
          break;
        }
      }
      if (samePrefix && fieldStore.path.length === path.length + 1) {
        items[fieldStore.path[path.length] as number] = fieldStore.state().value;
      } else if (samePrefix) {
        const subRoot = { arr: items };
        const updated = setAtPath(subRoot, ["arr", ...fieldStore.path.slice(path.length)], fieldStore.state().value);
        Object.assign(items, updated.arr);
      }
    }
  }
  return items as TItem[];
};
