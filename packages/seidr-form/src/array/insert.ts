import { isUndef } from "@fimbul-works/hvat";
import type { ArrayElement, ArrayPath, FieldPathValue, FormInstance } from "../types.js";
import { commitArrayChange } from "./commit-array-change.js";
import { ensureArrayStore } from "./ensure-array-store.js";
import { readCurrentArray } from "./read-current-array.js";

/**
 * Inserts an item into an array field at `at` (defaults to appending at the end).
 */
export const insert = <TInput extends Record<string, unknown>, TOutput, const P extends ArrayPath<TInput>>(
  form: FormInstance<TInput, TOutput>,
  path: P,
  item: ArrayElement<FieldPathValue<TInput, P>>,
  at?: number,
): void => {
  const arrayStore = ensureArrayStore(form, path);
  const current = readCurrentArray(form, path);
  const curEntries = arrayStore.items();
  const targetIdx = isUndef(at) ? current.length : Math.max(0, Math.min(at, current.length));

  const nextValues = [...current.slice(0, targetIdx), item, ...current.slice(targetIdx)];
  const nextEntries = [
    ...curEntries.slice(0, targetIdx),
    { key: `${arrayStore.key}:${arrayStore.nextId++}` },
    ...curEntries.slice(targetIdx),
  ];
  commitArrayChange(form, path, nextValues, nextEntries, (i) => (i >= targetIdx ? i + 1 : i));
};
