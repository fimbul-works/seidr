import { isPromLike } from "@fimbul-works/hvat";
import type { FormContext } from "../context/types.js";
import { setMapFlag } from "../state/set-map-flag.js";
import { syncErrorsState } from "../state/sync-errors-state.js";
import { syncWarningsState } from "../state/sync-warnings-state.js";
import type { FieldValidatorFn, ValidationTrigger } from "../types.js";
import { allMaybe } from "../utils/all-maybe.js";
import { getByPath, normalizePath } from "../utils/path.js";
import { thenMaybe } from "../utils/then-maybe.js";
import { evaluateFieldValidators } from "./evaluate-field-validators.js";
import { runFormValidators } from "./run-form-validators.js";
import type { ParsedFieldOutcome, ParsedFormOutcome } from "./types.js";

/**
 * Validates a single field path using its field validators/warnings and form-level validators,
 * aborting any superseded in-flight validation for that field and refreshing cross-field errors
 * for already-validated or errored siblings.
 *
 * @template {Record<string, unknown>} TInput - Form input values shape
 * @template TOutput - Validated/coerced output shape
 * @param {FormContext<TInput, TOutput>} ctx - Internal form context
 * @param {string} rawPath - Target field path
 * @param {ValidationTrigger} [_trigger="change"] - Trigger event that initiated validation
 * @returns {Promise<boolean>} Resolves to `true` when the field has no errors after validation
 */
export const validateField = <TInput extends Record<string, unknown>, TOutput>(
  ctx: FormContext<TInput, TOutput>,
  rawPath: string,
  _trigger: ValidationTrigger = "change",
): Promise<boolean> => {
  const path = normalizePath(rawPath);
  if (ctx.disposed) {
    return Promise.resolve(false);
  }

  const record = ctx.fieldRecords.get(path);
  if (record) {
    record.abortController?.abort();
    record.abortController = new AbortController();
    record.seq += 1;
  }

  const seq = record?.seq ?? 0;
  const signal = record?.abortController?.signal ?? new AbortController().signal;
  const currentValues = ctx.valuesState();
  const fieldValue = getByPath(currentValues, path);

  const fieldValidateTask = record?.options.validate
    ? evaluateFieldValidators(record.options.validate, fieldValue, currentValues, signal, path)
    : { errors: [], warnings: [] };

  const fieldWarnTask = record?.options.warn
    ? evaluateFieldValidators(
        record.options.warn as FieldValidatorFn<unknown, TInput>[],
        fieldValue,
        currentValues,
        signal,
        path,
      )
    : { errors: [], warnings: [] };

  const formTask = runFormValidators(ctx, currentValues, signal);
  const anyAsync = isPromLike(fieldValidateTask) || isPromLike(fieldWarnTask) || isPromLike(formTask);

  if (anyAsync) {
    setMapFlag(ctx.validatingMapState, path, true);
  }

  const commit = ([fieldRes, warnRes, formRes]: [
    ParsedFieldOutcome,
    ParsedFieldOutcome,
    ParsedFormOutcome,
  ]): boolean => {
    if (ctx.disposed || signal.aborted || (record && seq !== record.seq)) {
      if (anyAsync && record && seq === record.seq) {
        setMapFlag(ctx.validatingMapState, path, false);
      }
      return false;
    }

    if (anyAsync) {
      setMapFlag(ctx.validatingMapState, path, false);
    }

    if (fieldRes.errors.length > 0) {
      ctx.fieldErrors.set(path, fieldRes.errors);
    } else {
      ctx.fieldErrors.delete(path);
    }

    const combinedFieldWarnings = [...fieldRes.warnings, ...warnRes.warnings, ...warnRes.errors];
    if (combinedFieldWarnings.length > 0) {
      ctx.fieldWarnings.set(path, combinedFieldWarnings);
    } else {
      ctx.fieldWarnings.delete(path);
    }

    const validatedSnapshot = ctx.validatedMapState();
    const errorsSnapshot = ctx.errorsMapState();
    const targetFormErr = formRes.errors.get(path);
    if (targetFormErr && targetFormErr.length > 0) {
      ctx.formErrors.set(path, targetFormErr);
    } else {
      ctx.formErrors.delete(path);
    }

    // Refresh already-validated or errored sibling fields so cross-field rules clear stale errors
    for (const candidatePath of new Set([
      ...Object.keys(validatedSnapshot),
      ...Object.keys(errorsSnapshot),
      ...formRes.errors.keys(),
    ])) {
      if (candidatePath === path) {
        continue;
      }
      if (!validatedSnapshot[candidatePath] && !errorsSnapshot[candidatePath]?.length) {
        continue;
      }
      const siblingErr = formRes.errors.get(candidatePath);
      if (siblingErr && siblingErr.length > 0) {
        ctx.formErrors.set(candidatePath, siblingErr);
      } else {
        ctx.formErrors.delete(candidatePath);
      }
    }

    const targetFormWarn = formRes.warnings.get(path);
    if (targetFormWarn && targetFormWarn.length > 0) {
      ctx.formWarnings.set(path, targetFormWarn);
    } else {
      ctx.formWarnings.delete(path);
    }

    setMapFlag(ctx.validatedMapState, path, true);
    syncErrorsState(ctx);
    syncWarningsState(ctx);

    const resolvedErrors = ctx.errorsMapState()[path];
    return !resolvedErrors || resolvedErrors.length === 0;
  };

  try {
    const combined = allMaybe<ParsedFieldOutcome | ParsedFormOutcome>([fieldValidateTask, fieldWarnTask, formTask]);
    const outcome = thenMaybe(combined, (arr) =>
      commit(arr as [ParsedFieldOutcome, ParsedFieldOutcome, ParsedFormOutcome]),
    );
    return Promise.resolve(outcome);
  } catch (error) {
    if (anyAsync) {
      setMapFlag(ctx.validatingMapState, path, false);
    }
    return Promise.reject(error);
  }
};
