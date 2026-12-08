/**
 * Reads the current user value from a native DOM form control.
 *
 * @param {HTMLElement} el - Input, textarea, or select element
 * @param {unknown} current - Previous value (used when an unchecked radio receives an event)
 * @returns {unknown} Extracted element input value
 */
export const getElementInput = (el: HTMLElement, current: unknown): unknown => {
  const input = el as HTMLInputElement;
  if (input.type === "checkbox") {
    return input.checked;
  }
  if (input.type === "radio") {
    return input.checked ? input.value : current;
  }
  if (input.type === "file") {
    const files = input.files;
    if (!files) {
      return input.multiple ? [] : undefined;
    }
    return input.multiple ? Array.from(files) : files[0];
  }
  if (el.tagName === "SELECT") {
    const select = el as HTMLSelectElement;
    if (select.multiple) {
      return Array.from(select.options)
        .filter((opt) => opt.selected && !opt.disabled)
        .map((opt) => opt.value);
    }
  }
  return input.value;
};
