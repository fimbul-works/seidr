import type { FormContext } from "../context/types.js";
import { cancelPendingDebounced } from "../field/cancel-pending-debounced.js";

/**
 * Disposes the form instance by aborting in-flight form and field validations, cancelling
 * pending debounced timers, invoking all registered ref/DOM cleanups, and clearing registries.
 * Safe to invoke multiple times.
 *
 * @template {Record<string, unknown>} TInput - Form input values shape
 * @template TOutput - Validated/coerced output shape
 * @param {FormContext<TInput, TOutput>} ctx - Internal form context
 */
export const destroyForm = <TInput extends Record<string, unknown>, TOutput>(
  ctx: FormContext<TInput, TOutput>,
): void => {
  if (ctx.disposed) {
    return;
  }
  ctx.disposed = true;
  ctx.formAbortController?.abort();
  ctx.formAbortController = null;
  for (const record of ctx.fieldRecords.values()) {
    cancelPendingDebounced(record);
    record.abortController?.abort();
    record.abortController = null;
  }
  for (const cleanup of ctx.unmountCleanups) {
    cleanup();
  }
  ctx.unmountCleanups.clear();
  ctx.fieldRecords.clear();
  ctx.arrayTrackers.clear();
};
