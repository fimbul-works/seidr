import type { ArrayPath, FormInstance } from "../types.js";
import { commitArrayChange } from "./commit-array-change.js";
import { ensureArrayStore } from "./ensure-array-store.js";
import { readCurrentArray } from "./read-current-array.js";

/** Removes the item at `at` from an array field. */
export const remove = <TInput extends Record<string, unknown>, TOutput, const P extends ArrayPath<TInput>>(
  form: FormInstance<TInput, TOutput>,
  path: P,
  at: number,
): void => {
  const arrayStore = ensureArrayStore(form, path);
  const current = readCurrentArray(form, path);
  if (at < 0 || at >= current.length) {
    return;
  }
  const curEntries = arrayStore.items();
  commitArrayChange(
    form,
    path,
    current.filter((_, i) => i !== at),
    curEntries.filter((_, i) => i !== at),
    (i) => (i === at ? null : i > at ? i - 1 : i),
  );
};
