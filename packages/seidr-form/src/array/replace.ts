import type { ArrayElement, ArrayPath, FieldPathValue, FormInstance } from "../types.js";
import { commitArrayChange } from "./commit-array-change.js";
import { ensureArrayStore } from "./ensure-array-store.js";

/** Replaces an entire array field with `nextItems`. */
export const replace = <TInput extends Record<string, unknown>, TOutput, const P extends ArrayPath<TInput>>(
  form: FormInstance<TInput, TOutput>,
  path: P,
  nextItems: Array<ArrayElement<FieldPathValue<TInput, P>>>,
): void => {
  const arrayStore = ensureArrayStore(form, path);
  const nextEntries = nextItems.map(() => ({ key: `${arrayStore.key}:${arrayStore.nextId++}` }));
  commitArrayChange(form, path, [...nextItems], nextEntries, () => null);
};
