import type { InternalFormStore } from "../types.js";
import { setAtPath } from "./set-at-path.js";

/**
 * Builds an up-to-date form values snapshot from base values + all registered fields.
 *
 * @template {Record<string, unknown>} TInput
 * @param {InternalFormStore<TInput, unknown>} store - Form store
 * @returns {TInput} Snapshot ready for Standard Schema validation
 */
export const collectFormValues = <TInput extends Record<string, unknown>>(
  store: InternalFormStore<TInput, unknown>,
): TInput => {
  let snapshot: Record<string, unknown> = { ...store.values };
  for (const fieldStore of store.fieldStores.values()) {
    snapshot = setAtPath(snapshot, fieldStore.path, fieldStore.state().value);
  }
  return snapshot as TInput;
};
