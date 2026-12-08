import { isArr } from "@fimbul-works/hvat";

/**
 * Synchronizes a mounted native DOM control element with programmatic `setValue` / `reset` updates.
 *
 * @param {HTMLElement} el - Target form control element
 * @param {unknown} value - New field value
 */
export const syncElementDom = (el: HTMLElement, value: unknown): void => {
  const input = el as HTMLInputElement;
  if (input.type === "checkbox") {
    input.checked = Boolean(value);
    return;
  }
  if (input.type === "radio") {
    input.checked = value != null && input.value === String(value);
    return;
  }
  if (input.type === "file") {
    if (value == null || (isArr(value) && value.length === 0)) {
      input.value = "";
    }
    return;
  }
  if (el.tagName === "SELECT") {
    const select = el as HTMLSelectElement;
    if (select.multiple && isArr(value)) {
      const selected = new Set(value.map(String));
      for (const opt of select.options) {
        opt.selected = selected.has(opt.value);
      }
      return;
    }
    const str = value == null ? "" : String(value);
    if (select.value !== str) {
      select.value = str;
    }
    queueMicrotask(() => {
      if (select.value !== str) {
        select.value = str;
      }
    });
    return;
  }
  if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") {
    const str = value == null ? "" : String(value);
    if (input.value !== str) {
      input.value = str;
    }
  }
};
