import type { ArrayPath, FormInstance } from "../types.js";
import { commitArrayChange } from "./commit-array-change.js";
import { ensureArrayStore } from "./ensure-array-store.js";
import { readCurrentArray } from "./read-current-array.js";

/** Moves an item from index `from` to index `to`. */
export const move = <TInput extends Record<string, unknown>, TOutput, const P extends ArrayPath<TInput>>(
  form: FormInstance<TInput, TOutput>,
  path: P,
  from: number,
  to: number,
): void => {
  const arrayStore = ensureArrayStore(form, path);
  const current = readCurrentArray(form, path);
  if (from === to || from < 0 || to < 0 || from >= current.length || to >= current.length) {
    return;
  }
  const nextValues = [...current];
  const nextEntries = [...arrayStore.items()];
  const [movedVal] = nextValues.splice(from, 1);
  const [movedEntry] = nextEntries.splice(from, 1);
  nextValues.splice(to, 0, movedVal);
  nextEntries.splice(to, 0, movedEntry!);
  commitArrayChange(form, path, nextValues, nextEntries, (i) => {
    if (i === from) return to;
    if (from < to) return i > from && i <= to ? i - 1 : i;
    return i >= to && i < from ? i + 1 : i;
  });
};
