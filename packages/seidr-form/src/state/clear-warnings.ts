import { isUndef } from "@fimbul-works/hvat";
import type { FormContext } from "../context/types.js";
import { normalizePath } from "../utils/path.js";
import { syncWarningsState } from "./sync-warnings-state.js";

/**
 * Clears all warnings across the form when `rawPath` is omitted, or clears form/field/manual
 * warnings for a specific field path.
 *
 * @template {Record<string, unknown>} TInput - Form input values shape
 * @template TOutput - Validated/coerced output shape
 * @param {FormContext<TInput, TOutput>} ctx - Internal form context
 * @param {string} [rawPath] - Optional field path to clear; omit to clear all warnings
 */
export const clearWarnings = <TInput extends Record<string, unknown>, TOutput>(
  ctx: FormContext<TInput, TOutput>,
  rawPath?: string,
): void => {
  if (isUndef(rawPath)) {
    ctx.formWarnings.clear();
    ctx.fieldWarnings.clear();
    ctx.manualWarnings.clear();
    syncWarningsState(ctx);
    return;
  }
  const path = normalizePath(rawPath);
  ctx.formWarnings.delete(path);
  ctx.fieldWarnings.delete(path);
  ctx.manualWarnings.delete(path);
  syncWarningsState(ctx);
};
