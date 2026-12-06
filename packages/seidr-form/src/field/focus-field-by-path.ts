import type { FormContext } from "../context/types.js";
import { focusFieldElement } from "../utils/focus.js";

/**
 * Attempts to focus the first focusable DOM element registered for `path`.
 * Always returns `false` during SSR.
 *
 * @template {Record<string, unknown>} TInput - Form input values shape
 * @template TOutput - Validated/coerced output shape
 * @param {FormContext<TInput, TOutput>} ctx - Internal form context
 * @param {string} path - Normalized dot-separated field path
 * @returns {boolean} True when an element for `path` was found and focused
 */
export const focusFieldByPath = <TInput extends Record<string, unknown>, TOutput>(
  ctx: FormContext<TInput, TOutput>,
  path: string,
): boolean => {
  if (ctx.server) {
    return false;
  }
  const record = ctx.fieldRecords.get(path);
  if (!record) {
    return false;
  }
  for (const el of record.elements) {
    if (focusFieldElement(el)) {
      return true;
    }
  }
  return false;
};
