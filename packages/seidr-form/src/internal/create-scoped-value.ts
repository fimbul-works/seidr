import { createValue, type Value } from "@fimbul-works/seidr";
import type { InternalFormStore } from "../types.js";

/**
 * Creates a deterministic unhydrated `Value` scoped to the form's `id` counter.
 *
 * @template T
 * @param {InternalFormStore<Record<string, unknown>, unknown>} store - Form store
 * @param {T} init - Initial value
 * @returns {Value<T>} Created observable value
 */
export const createScopedValue = <T>(store: InternalFormStore<Record<string, unknown>, unknown>, init: T): Value<T> =>
  createValue<T>(init, { id: `${store.id}-${++store.seq}`, hydrate: false });
