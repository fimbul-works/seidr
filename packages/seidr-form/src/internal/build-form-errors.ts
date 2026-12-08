import type { FormError, PendingFieldError } from "../types.js";

/**
 * Builds the flat `FormError[]` list from root error strings and field error entries.
 *
 * @param {readonly string[]} rootErrors - Root-level form error messages
 * @param {ReadonlyMap<string, PendingFieldError>} fieldErrors - Field-level error entries keyed by path
 * @returns {FormError[]} Combined structured form errors
 */
export const buildFormErrors = (
  rootErrors: readonly string[],
  fieldErrors: ReadonlyMap<string, PendingFieldError>,
): FormError[] => {
  const result: FormError[] = [];
  for (const message of rootErrors) {
    result.push({ message });
  }
  for (const entry of fieldErrors.values()) {
    for (const message of entry.errors) {
      result.push({ message, path: entry.path });
    }
  }
  return result;
};
