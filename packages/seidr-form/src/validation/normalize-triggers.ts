import { isArr, isUndef } from "@fimbul-works/hvat";
import type { ValidationTrigger } from "../types.js";

/**
 * Converts a single or array validation trigger configuration into a `Set`, falling back
 * to `fallback` when the option is `undefined`.
 *
 * @param {ValidationTrigger | ValidationTrigger[] | undefined} value - Configured trigger(s)
 * @param {ValidationTrigger[]} fallback - Default triggers used when `value` is undefined
 * @returns {Set<ValidationTrigger>} Normalized set of active validation triggers
 */
export const normalizeTriggers = (
  value: ValidationTrigger | ValidationTrigger[] | undefined,
  fallback: ValidationTrigger[],
): Set<ValidationTrigger> => {
  if (isUndef(value)) {
    return new Set(fallback);
  }
  return new Set(isArr(value) ? value : [value]);
};
