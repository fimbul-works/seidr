import { isNullish, isObj, isStr } from "@fimbul-works/hvat";
import type { FieldValidationResult } from "../types.js";
import type { ParsedFieldOutcome } from "./types.js";

/**
 * Parses a custom field validator's return value (string, `{ error, warning }`, or empty/nullish)
 * into separate `errors` and `warnings` string arrays.
 *
 * @param {unknown} raw - Raw return value from a custom field validator
 * @returns {ParsedFieldOutcome} Normalized field errors and warnings
 */
export const parseFieldOutcome = (raw: unknown): ParsedFieldOutcome => {
  if (isNullish(raw)) {
    return { errors: [], warnings: [] };
  }
  if (isStr(raw)) {
    return { errors: raw.length > 0 ? [raw] : [], warnings: [] };
  }
  if (isObj<FieldValidationResult>(raw)) {
    const errors = isStr(raw.error) && raw.error.length > 0 ? [raw.error] : [];
    const warnings = isStr(raw.warning) && raw.warning.length > 0 ? [raw.warning] : [];
    return { errors, warnings };
  }
  return { errors: [], warnings: [] };
};
