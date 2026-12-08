import { FOCUSABLE_SELECTOR } from "../constants.js";

/**
 * Focuses `el` itself or its first focusable descendant (for composite Seidr UI roots).
 *
 * @param {HTMLElement | null | undefined} el - Field element or composite root
 * @returns {boolean} True when an element received focus
 */
export const focusElement = (el: HTMLElement | null | undefined): boolean => {
  if (!el) {
    return false;
  }
  el.focus();
  if ((el.getRootNode() as Document | ShadowRoot).activeElement === el) {
    return true;
  }
  const inner = el.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
  if (!inner) {
    return false;
  }
  inner.focus();
  return (inner.getRootNode() as Document | ShadowRoot).activeElement === inner;
};
