import type { FormContext } from "../context/types.js";
import { syncWarningsState } from "../state/sync-warnings-state.js";
import type { FieldValidatorFn } from "../types.js";
import { allMaybe } from "../utils/all-maybe.js";
import { getByPath } from "../utils/path.js";
import { thenMaybe } from "../utils/then-maybe.js";
import { emptyFormOutcome } from "./empty-form-outcome.js";
import { evaluateFieldValidators } from "./evaluate-field-validators.js";
import { parseCustomFormResult } from "./parse-custom-form-result.js";
import type { ParsedFieldOutcome, ParsedFormOutcome } from "./types.js";

/**
 * Runs only non-blocking warning evaluators (both field-level `warn` and form-level `warn`)
 * for `path` when an input/change event does not trigger blocking validation.
 *
 * @template {Record<string, unknown>} TInput - Form input values shape
 * @template TOutput - Validated/coerced output shape
 * @param {FormContext<TInput, TOutput>} ctx - Internal form context
 * @param {string} path - Normalized dot-separated field path
 */
export const evaluateFieldWarningsOnly = <TInput extends Record<string, unknown>, TOutput>(
  ctx: FormContext<TInput, TOutput>,
  path: string,
): void => {
  const record = ctx.fieldRecords.get(path);
  const hasFieldWarn = Boolean(record?.options.warn);
  const hasFormWarn = Boolean(ctx.options.warn);
  if (!hasFieldWarn && !hasFormWarn) {
    return;
  }

  const currentValues = ctx.valuesState();
  const fieldValue = getByPath(currentValues, path);
  const controller = new AbortController();

  const fieldTask = record?.options.warn
    ? evaluateFieldValidators(
        record.options.warn as FieldValidatorFn<unknown, TInput>[],
        fieldValue,
        currentValues,
        controller.signal,
        path,
      )
    : { errors: [], warnings: [] };

  const formWarnTask = ctx.options.warn
    ? thenMaybe(ctx.options.warn(currentValues, { signal: controller.signal }), parseCustomFormResult)
    : emptyFormOutcome();

  const finish = ([fieldRes, formRes]: [ParsedFieldOutcome, ParsedFormOutcome]): void => {
    if (ctx.disposed) {
      return;
    }
    const nextWarn = [...fieldRes.warnings, ...fieldRes.errors];
    const nextMapVal = nextWarn.length > 0 ? nextWarn : undefined;
    if (nextMapVal) {
      ctx.fieldWarnings.set(path, nextMapVal);
    } else {
      ctx.fieldWarnings.delete(path);
    }

    if (hasFormWarn) {
      const formWarnForField = formRes.warnings.get(path) ?? formRes.errors.get(path);
      if (formWarnForField && formWarnForField.length > 0) {
        ctx.formWarnings.set(path, formWarnForField);
      } else {
        ctx.formWarnings.delete(path);
      }
    }
    syncWarningsState(ctx);
  };

  const combined = allMaybe<ParsedFieldOutcome | ParsedFormOutcome>([fieldTask, formWarnTask]);
  thenMaybe(combined, (arr) => finish(arr as [ParsedFieldOutcome, ParsedFormOutcome]));
};
