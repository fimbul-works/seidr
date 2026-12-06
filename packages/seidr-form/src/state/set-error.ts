import type { FormContext } from "../context/types.js";
import { normalizePath } from "../utils/path.js";
import { toMessages } from "../utils/to-messages.js";
import { syncErrorsState } from "./sync-errors-state.js";

/**
 * Sets or clears a manual error message on a field path (or the form root when `rawPath`
 * normalizes to `""`) and synchronizes the reactive `errorsMapState`.
 *
 * @template {Record<string, unknown>} TInput - Form input values shape
 * @template TOutput - Validated/coerced output shape
 * @param {FormContext<TInput, TOutput>} ctx - Internal form context
 * @param {string} rawPath - Target field path, or `""` for the root form error
 * @param {string | string[] | undefined} message - Error message(s) to set, or `undefined`/empty to clear
 */
export const setError = <TInput extends Record<string, unknown>, TOutput>(
  ctx: FormContext<TInput, TOutput>,
  rawPath: string,
  message: string | string[] | undefined,
): void => {
  const path = normalizePath(rawPath);
  const msgs = toMessages(message);
  if (!path) {
    ctx.rootErrorState(msgs[0]);
    return;
  }
  if (msgs.length > 0) {
    ctx.manualErrors.set(path, msgs);
  } else {
    ctx.manualErrors.delete(path);
  }
  syncErrorsState(ctx);
};
