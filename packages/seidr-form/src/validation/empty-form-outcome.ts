import type { ParsedFormOutcome } from "./types.js";

/**
 * Creates a blank `ParsedFormOutcome` container with empty error/warning buckets.
 *
 * @returns {ParsedFormOutcome} Empty form validation outcome
 */
export const emptyFormOutcome = (): ParsedFormOutcome => ({
  errors: new Map(),
  warnings: new Map(),
  rootError: undefined,
  hasCoercedOutput: false,
  output: undefined,
});
