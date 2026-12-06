import type { FormContext } from "../context/types.js";
import { issuePathToDotPath } from "../standard-schema.js";
import { appendBucketMessage } from "../state/append-bucket-message.js";
import { allMaybe } from "../utils/all-maybe.js";
import { cloneValue, normalizePath } from "../utils/path.js";
import { thenMaybe } from "../utils/then-maybe.js";
import { emptyFormOutcome } from "./empty-form-outcome.js";
import { parseCustomFormResult } from "./parse-custom-form-result.js";
import type { ParsedFormOutcome } from "./types.js";

/**
 * Executes form-level `schema`, `validate`, and `warn` evaluators against `currentValues` and
 * merges their issues, warnings, root errors, and coerced output into a single `ParsedFormOutcome`.
 *
 * @template {Record<string, unknown>} TInput - Form input values shape
 * @template TOutput - Validated/coerced output shape
 * @param {FormContext<TInput, TOutput>} ctx - Internal form context
 * @param {TInput} currentValues - Snapshot of current form values
 * @param {AbortSignal} signal - Cancellation signal for async validators
 * @returns {ParsedFormOutcome | Promise<ParsedFormOutcome>} Merged form validation outcome
 */
export const runFormValidators = <TInput extends Record<string, unknown>, TOutput>(
  ctx: FormContext<TInput, TOutput>,
  currentValues: TInput,
  signal: AbortSignal,
): ParsedFormOutcome | Promise<ParsedFormOutcome> => {
  const { options } = ctx;
  const tasks: Array<ParsedFormOutcome | Promise<ParsedFormOutcome>> = [];

  if (options.schema) {
    const std = options.schema["~standard"];
    const res = std.validate(currentValues);
    tasks.push(
      thenMaybe(res, (validated) => {
        const outcome = emptyFormOutcome();
        if (validated.issues && validated.issues.length > 0) {
          for (const issue of validated.issues) {
            const dotPath = normalizePath(issuePathToDotPath(issue.path));
            if (!dotPath) {
              outcome.rootError ??= issue.message;
            } else {
              appendBucketMessage(outcome.errors, dotPath, issue.message);
            }
          }
        } else if (!validated.issues) {
          outcome.hasCoercedOutput = true;
          outcome.output = validated.value;
        }
        return outcome;
      }),
    );
  }

  if (options.validate) {
    tasks.push(thenMaybe(options.validate(currentValues, { signal }), parseCustomFormResult));
  }

  if (options.warn) {
    tasks.push(
      thenMaybe(options.warn(currentValues, { signal }), (raw) => {
        const parsed = parseCustomFormResult(raw);
        // Move bare map results from `warn` into warnings instead of blocking errors
        for (const [k, msgs] of parsed.errors.entries()) {
          for (const m of msgs) {
            appendBucketMessage(parsed.warnings, k, m);
          }
        }
        parsed.errors.clear();
        return parsed;
      }),
    );
  }

  if (tasks.length === 0) {
    return {
      ...emptyFormOutcome(),
      hasCoercedOutput: true,
      output: cloneValue(currentValues),
    };
  }

  return thenMaybe(allMaybe(tasks), (outcomes) => {
    const merged = emptyFormOutcome();
    for (const item of outcomes) {
      for (const [k, msgs] of item.errors.entries()) {
        for (const msg of msgs) {
          appendBucketMessage(merged.errors, k, msg);
        }
      }
      for (const [k, msgs] of item.warnings.entries()) {
        for (const msg of msgs) {
          appendBucketMessage(merged.warnings, k, msg);
        }
      }
      if (item.rootError && !merged.rootError) {
        merged.rootError = item.rootError;
      }
      if (item.hasCoercedOutput) {
        merged.hasCoercedOutput = true;
        merged.output = item.output;
      }
    }
    return merged;
  });
};
