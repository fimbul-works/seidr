import type { InternalFieldStore } from "../types.js";
import { focusElement } from "./focus-element.js";

/**
 * Focuses the first mounted element attached to `fieldStore`.
 *
 * @param {InternalFieldStore<unknown>} fieldStore - Target field store
 * @returns {boolean} True when an element received focus
 */
export const focusFieldStore = (fieldStore: InternalFieldStore<unknown>): boolean => {
  for (const el of fieldStore.elements) {
    if (focusElement(el)) {
      return true;
    }
  }
  return false;
};
