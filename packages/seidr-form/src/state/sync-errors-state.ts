import type { FormContext } from "../context/types.js";
import { deepEqual } from "../utils/path.js";
import { mergeBuckets } from "./merge-buckets.js";

/**
 * Recomputes the merged reactive `errorsMapState` from form, field, and manual error buckets,
 * updating the atom only when the resulting map actually changed.
 *
 * @template {Record<string, unknown>} TInput - Form input values shape
 * @template TOutput - Validated/coerced output shape
 * @param {FormContext<TInput, TOutput>} ctx - Internal form context
 */
export const syncErrorsState = <TInput extends Record<string, unknown>, TOutput>(
  ctx: FormContext<TInput, TOutput>,
): void => {
  const next = mergeBuckets(ctx.formErrors, ctx.fieldErrors, ctx.manualErrors);
  if (!deepEqual(ctx.errorsMapState(), next)) {
    ctx.errorsMapState(next);
  }
};
