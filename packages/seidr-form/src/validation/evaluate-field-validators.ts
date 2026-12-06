import { isArr } from "@fimbul-works/hvat";
import { isStandardSchema } from "../standard-schema.js";
import type { FieldValidator } from "../types.js";
import { allMaybe } from "../utils/all-maybe.js";
import { thenMaybe } from "../utils/then-maybe.js";
import { parseFieldOutcome } from "./parse-field-outcome.js";
import type { ParsedFieldOutcome } from "./types.js";

/**
 * Evaluates a single field validator or array of validators (supporting both Standard Schema v1
 * validators and custom validator functions) and deduplicates resulting error and warning messages.
 *
 * @template {Record<string, unknown>} TInput - Form input values shape
 * @param {FieldValidator<unknown, TInput> | FieldValidator<unknown, TInput>[] | undefined} validators - Field validator(s)
 * @param {unknown} fieldValue - Current value at `path`
 * @param {TInput} allValues - Snapshot of all form values
 * @param {AbortSignal} signal - Cancellation signal for async validators
 * @param {string} path - Normalized dot-separated field path
 * @returns {ParsedFieldOutcome | Promise<ParsedFieldOutcome>} Deduplicated field errors and warnings
 */
export const evaluateFieldValidators = <TInput extends Record<string, unknown>>(
  validators: FieldValidator<unknown, TInput> | FieldValidator<unknown, TInput>[] | undefined,
  fieldValue: unknown,
  allValues: TInput,
  signal: AbortSignal,
  path: string,
): ParsedFieldOutcome | Promise<ParsedFieldOutcome> => {
  if (!validators) {
    return { errors: [], warnings: [] };
  }
  const list = isArr(validators) ? validators : [validators];
  const tasks = list.map((validator): ParsedFieldOutcome | Promise<ParsedFieldOutcome> => {
    if (isStandardSchema(validator)) {
      return thenMaybe(validator["~standard"].validate(fieldValue), (res) => {
        if (res.issues && res.issues.length > 0) {
          return { errors: res.issues.map((i) => i.message), warnings: [] };
        }
        return { errors: [], warnings: [] };
      });
    }
    return thenMaybe(validator(fieldValue, { values: allValues, signal, path }), parseFieldOutcome);
  });

  return thenMaybe(allMaybe(tasks), (results) => {
    const errorsAcc: string[] = [];
    const warningsAcc: string[] = [];
    for (const res of results) {
      for (const err of res.errors) {
        if (!errorsAcc.includes(err)) {
          errorsAcc.push(err);
        }
      }
      for (const warnMsg of res.warnings) {
        if (!warningsAcc.includes(warnMsg)) {
          warningsAcc.push(warnMsg);
        }
      }
    }
    return { errors: errorsAcc, warnings: warningsAcc };
  });
};
