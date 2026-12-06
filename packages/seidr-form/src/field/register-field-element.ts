import type { FieldInternalRecord } from "./types.js";

/**
 * Registers a mounted DOM element on a field's internal record so `focus()` and
 * `focusFirstError()` can locate and focus it.
 *
 * @template TValue - Field value type
 * @template {Record<string, unknown>} TValues - Root form values shape
 * @param {FieldInternalRecord<TValue, TValues>} record - Target field record
 * @param {HTMLElement | null} el - Mounted element or `null`
 */
export const registerFieldElement = <TValue, TValues extends Record<string, unknown>>(
  record: FieldInternalRecord<TValue, TValues>,
  el: HTMLElement | null,
): void => {
  if (el) {
    record.elements.add(el);
    record.ref(el);
  }
};
