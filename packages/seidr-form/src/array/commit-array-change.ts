import { INTERNAL } from "../constants.js";
import { setAtPath } from "../internal/index.js";
import type { FormInstance, FormPath, InternalFormStore } from "../types.js";
import { validate } from "../validate/index.js";
import { ensureArrayStore } from "./ensure-array-store.js";
import { shiftDescendantFields } from "./shift-descendant-fields.js";

/**
 * Applies updated array values, remaps descendant fields, updates stable `List` items,
 * and triggers validation when active.
 *
 * @template {Record<string, unknown>} TInput
 * @template TOutput
 * @param {FormInstance<TInput, TOutput>} form - Form instance
 * @param {FormPath} path - Tuple path to the array field
 * @param {unknown[]} nextValues - Updated array values
 * @param {Array<{ key: string }>} nextEntries - Updated entry keys
 * @param {(oldIndex: number) => number | null} mapIndex - Index permutation mapper
 */
export const commitArrayChange = <TInput extends Record<string, unknown>, TOutput>(
  form: FormInstance<TInput, TOutput>,
  path: FormPath,
  nextValues: unknown[],
  nextEntries: Array<{ key: string }>,
  mapIndex: (oldIndex: number) => number | null,
): void => {
  const store = form[INTERNAL] as InternalFormStore<Record<string, unknown>, unknown>;
  const arrayStore = ensureArrayStore(form, path);
  store.values = setAtPath(store.values, path, nextValues);
  shiftDescendantFields(store, path, mapIndex);
  arrayStore.items(nextEntries.map((entry, index) => ({ key: entry.key, index })));

  const useReval = store.validateOn === "submit" ? store.state().isSubmitted : store.pendingErrors.size > 0;
  const activeMode = useReval ? store.revalidateOn : store.validateOn;
  if (activeMode === "input" || activeMode === "change") {
    validate(form);
  }
};
