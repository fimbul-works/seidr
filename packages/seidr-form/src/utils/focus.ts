const FOCUSABLE_SELECTOR = [
  'input:not([disabled]):not([type="hidden"])',
  "textarea:not([disabled])",
  "select:not([disabled])",
  "button:not([disabled])",
  '[contenteditable]:not([contenteditable="false"])',
  '[tabindex]:not([tabindex="-1"]):not([disabled])',
].join(",");

const isDirectlyFocusable = (el: HTMLElement): boolean => {
  if ("disabled" in el && (el as HTMLInputElement).disabled) {
    return false;
  }
  if (el instanceof HTMLInputElement && el.type === "hidden") {
    return false;
  }
  const tag = el.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || tag === "BUTTON") {
    return true;
  }
  if (el.isContentEditable) {
    return true;
  }
  const tabIndex = el.getAttribute("tabindex");
  return tabIndex !== null && tabIndex !== "-1";
};

/**
 * Focuses either `el` itself (if directly focusable) or its first focusable descendant
 * (used for composite controls such as Seidr UI `TextField` / `Select` / `NumberField` roots).
 *
 * @param {HTMLElement | null | undefined} el - Field control or composite root element
 * @returns {boolean} True when a focusable element was found and focused
 */
export const focusFieldElement = (el: HTMLElement | null | undefined): boolean => {
  if (!el) {
    return false;
  }
  if (isDirectlyFocusable(el)) {
    el.focus();
    return true;
  }
  const inner = el.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
  if (inner) {
    inner.focus();
    return true;
  }
  return false;
};
