import { isUndef } from "@fimbul-works/hvat";
import type { FormContext } from "../context/types.js";
import { cancelPendingDebounced } from "../field/cancel-pending-debounced.js";
import { syncErrorsState } from "../state/sync-errors-state.js";
import { syncWarningsState } from "../state/sync-warnings-state.js";
import { cloneValue } from "../utils/path.js";

/**
 * Resets form values back to `initialValues` (or updates `initialValues` when `nextInitialValues`
 * is provided), aborts all pending validations, clears errors/warnings/touched/validated/submit
 * states, and resets tracked array keys.
 *
 * @template {Record<string, unknown>} TInput - Form input values shape
 * @template TOutput - Validated/coerced output shape
 * @param {FormContext<TInput, TOutput>} ctx - Internal form context
 * @param {TInput} [nextInitialValues] - Optional replacement initial values snapshot
 */
export const resetForm = <TInput extends Record<string, unknown>, TOutput>(
  ctx: FormContext<TInput, TOutput>,
  nextInitialValues?: TInput,
): void => {
  ctx.formAbortController?.abort();
  ctx.formAbortController = null;
  ctx.formValidationSeq += 1;

  for (const record of ctx.fieldRecords.values()) {
    cancelPendingDebounced(record);
    record.abortController?.abort();
    record.abortController = null;
    record.seq += 1;
  }

  if (!isUndef(nextInitialValues)) {
    ctx.initialValuesState(cloneValue(nextInitialValues));
  }
  ctx.valuesState(cloneValue(ctx.initialValuesState()));
  ctx.formErrors.clear();
  ctx.fieldErrors.clear();
  ctx.manualErrors.clear();
  ctx.formWarnings.clear();
  ctx.fieldWarnings.clear();
  ctx.manualWarnings.clear();
  ctx.rootErrorState(undefined);
  ctx.touchedMapState({});
  ctx.validatedMapState({});
  ctx.validatingMapState({});
  ctx.formValidatingCountState(0);
  ctx.submitCountState(0);
  ctx.isSubmittingState(false);
  ctx.arrayTrackers.clear();
  syncErrorsState(ctx);
  syncWarningsState(ctx);
};
