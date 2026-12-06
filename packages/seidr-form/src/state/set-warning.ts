import type { FormContext } from "../context/types.js";
import { normalizePath } from "../utils/path.js";
import { toMessages } from "../utils/to-messages.js";
import { syncWarningsState } from "./sync-warnings-state.js";

/**
 * Sets or clears a manual non-blocking warning message on a field path and synchronizes
 * the reactive `warningsMapState`.
 *
 * @template {Record<string, unknown>} TInput - Form input values shape
 * @template TOutput - Validated/coerced output shape
 * @param {FormContext<TInput, TOutput>} ctx - Internal form context
 * @param {string} rawPath - Target field path (empty paths are ignored)
 * @param {string | string[] | undefined} message - Warning message(s) to set, or `undefined`/empty to clear
 */
export const setWarning = <TInput extends Record<string, unknown>, TOutput>(
  ctx: FormContext<TInput, TOutput>,
  rawPath: string,
  message: string | string[] | undefined,
): void => {
  const path = normalizePath(rawPath);
  if (!path) {
    return;
  }
  const msgs = toMessages(message);
  if (msgs.length > 0) {
    ctx.manualWarnings.set(path, msgs);
  } else {
    ctx.manualWarnings.delete(path);
  }
  syncWarningsState(ctx);
};
