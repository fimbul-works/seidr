import { isNullish, isObj, isStr, isUndef } from "@fimbul-works/hvat";
import { appendBucketMessage } from "../state/append-bucket-message.js";
import { applyMessageRecord } from "../state/apply-message-record.js";
import type { FormValidationResult } from "../types.js";
import { normalizePath } from "../utils/path.js";
import { emptyFormOutcome } from "./empty-form-outcome.js";
import type { ParsedFormOutcome } from "./types.js";

/**
 * Parses the return value of a custom form-level `validate` or `warn` callback (supporting both
 * structured `{ errors, warnings, rootError, values }` objects and flat `{ path: message }` maps).
 *
 * @param {unknown} raw - Raw return value from a custom form validator
 * @returns {ParsedFormOutcome} Normalized errors, warnings, root error, and optional coerced output
 */
export const parseCustomFormResult = (raw: unknown): ParsedFormOutcome => {
  const parsed = emptyFormOutcome();
  if (isNullish(raw) || !isObj(raw)) {
    return parsed;
  }

  const candidate = raw as FormValidationResult<unknown> & Record<string, unknown>;
  const isStructured =
    ("errors" in candidate && (isObj(candidate.errors) || isUndef(candidate.errors))) ||
    ("warnings" in candidate && (isObj(candidate.warnings) || isUndef(candidate.warnings))) ||
    "rootError" in candidate ||
    "values" in candidate;

  if (isStructured) {
    if (isObj(candidate.errors)) {
      applyMessageRecord(parsed.errors, candidate.errors as Record<string, string | string[]>);
    }
    if (isObj(candidate.warnings)) {
      applyMessageRecord(parsed.warnings, candidate.warnings as Record<string, string | string[]>);
    }
    if (isStr(candidate.rootError) && candidate.rootError.length > 0) {
      parsed.rootError = candidate.rootError;
    }
    if ("values" in candidate && !isUndef(candidate.values)) {
      parsed.hasCoercedOutput = true;
      parsed.output = candidate.values;
    }
    return parsed;
  }

  for (const [rawKey, val] of Object.entries(candidate)) {
    if (!isStr(val) || val.length === 0) {
      continue;
    }
    if (rawKey === "" || rawKey === "_root") {
      parsed.rootError ??= val;
    } else {
      appendBucketMessage(parsed.errors, normalizePath(rawKey), val);
    }
  }
  return parsed;
};
