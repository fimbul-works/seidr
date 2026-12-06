import { isUndef } from "@fimbul-works/hvat";
import type { FormContext } from "../context/types.js";
import { normalizePath } from "../utils/path.js";
import { setMapFlag } from "./set-map-flag.js";
import { syncErrorsState } from "./sync-errors-state.js";

/**
 * Clears all form/field/manual errors across the entire form when `rawPath` is omitted,
 * clears `rootError` when `rawPath` normalizes to `""`, or clears errors and validated status
 * for a single field path.
 *
 * @template {Record<string, unknown>} TInput - Form input values shape
 * @template TOutput - Validated/coerced output shape
 * @param {FormContext<TInput, TOutput>} ctx - Internal form context
 * @param {string} [rawPath] - Optional field path to clear; omit to clear all errors
 */
export const clearErrors = <TInput extends Record<string, unknown>, TOutput>(
  ctx: FormContext<TInput, TOutput>,
  rawPath?: string,
): void => {
  if (isUndef(rawPath)) {
    ctx.formErrors.clear();
    ctx.fieldErrors.clear();
    ctx.manualErrors.clear();
    ctx.rootErrorState(undefined);
    ctx.validatedMapState({});
    syncErrorsState(ctx);
    return;
  }
  const path = normalizePath(rawPath);
  if (!path) {
    ctx.rootErrorState(undefined);
    return;
  }
  ctx.formErrors.delete(path);
  ctx.fieldErrors.delete(path);
  ctx.manualErrors.delete(path);
  setMapFlag(ctx.validatedMapState, path, false);
  syncErrorsState(ctx);
};
