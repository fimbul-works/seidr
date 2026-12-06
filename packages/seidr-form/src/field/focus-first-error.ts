import type { FormContext } from "../context/types.js";
import { focusFieldElement } from "../utils/focus.js";
import { focusFieldByPath } from "./focus-field-by-path.js";

/**
 * Focuses the first invalid field element in DOM document order (falling back to registered
 * error order if no connected elements are sortable). Always returns `false` during SSR.
 *
 * @template {Record<string, unknown>} TInput - Form input values shape
 * @template TOutput - Validated/coerced output shape
 * @param {FormContext<TInput, TOutput>} ctx - Internal form context
 * @returns {boolean} True when an invalid field element was found and focused
 */
export const focusFirstError = <TInput extends Record<string, unknown>, TOutput>(
  ctx: FormContext<TInput, TOutput>,
): boolean => {
  if (ctx.server) {
    return false;
  }
  const errMap = ctx.errorsMapState();
  const errorPaths = Object.keys(errMap).filter((p) => (errMap[p]?.length ?? 0) > 0);
  if (errorPaths.length === 0) {
    return false;
  }

  // Prefer DOM document order when multiple invalid elements are mounted
  const candidates: Array<{ path: string; el: HTMLElement }> = [];
  for (const path of errorPaths) {
    const record = ctx.fieldRecords.get(path);
    if (!record) {
      continue;
    }
    for (const el of record.elements) {
      if (el.isConnected) {
        candidates.push({ path, el });
        break;
      }
    }
  }

  if (candidates.length > 1) {
    candidates.sort((a, b) => {
      const pos = a.el.compareDocumentPosition(b.el);
      if (pos & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
      if (pos & Node.DOCUMENT_POSITION_PRECEDING) return 1;
      return 0;
    });
  }

  for (const { el } of candidates) {
    if (focusFieldElement(el)) {
      return true;
    }
  }

  for (const path of errorPaths) {
    if (focusFieldByPath(ctx, path)) {
      return true;
    }
  }
  return false;
};
