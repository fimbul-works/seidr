import type { ArrayPath, FormInstance } from "../types.js";
import { commitArrayChange } from "./commit-array-change.js";
import { ensureArrayStore } from "./ensure-array-store.js";
import { readCurrentArray } from "./read-current-array.js";

/** Swaps two items in an array field by index. */
export const swap = <TInput extends Record<string, unknown>, TOutput, const P extends ArrayPath<TInput>>(
  form: FormInstance<TInput, TOutput>,
  path: P,
  at: number,
  and: number,
): void => {
  const arrayStore = ensureArrayStore(form, path);
  const current = readCurrentArray(form, path);
  if (at === and || at < 0 || and < 0 || at >= current.length || and >= current.length) {
    return;
  }
  const nextValues = [...current];
  const nextEntries = [...arrayStore.items()];
  [nextValues[at], nextValues[and]] = [nextValues[and], nextValues[at]];
  [nextEntries[at], nextEntries[and]] = [nextEntries[and]!, nextEntries[at]!];
  commitArrayChange(form, path, nextValues, nextEntries, (i) => (i === at ? and : i === and ? at : i));
};
