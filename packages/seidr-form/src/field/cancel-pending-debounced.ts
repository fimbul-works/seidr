import type { FieldInternalRecord } from "./types.js";

/**
 * Cancels any pending debounced validation or warning timer stored on a field record.
 *
 * @template TValue - Field value type
 * @template {Record<string, unknown>} TValues - Root form values shape
 * @param {FieldInternalRecord<TValue, TValues> | undefined} record - Field bookkeeping record
 */
export const cancelPendingDebounced = <TValue, TValues extends Record<string, unknown>>(
  record: FieldInternalRecord<TValue, TValues> | undefined,
): void => {
  if (!record) {
    return;
  }
  record.debouncedRun?.cancel();
  record.debouncedWarnRun?.cancel();
};
