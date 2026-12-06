import { isPromLike } from "@fimbul-works/hvat";
import type { FormContext } from "../context/types.js";
import { cancelPendingDebounced } from "../field/cancel-pending-debounced.js";
import { syncErrorsState } from "../state/sync-errors-state.js";
import { syncWarningsState } from "../state/sync-warnings-state.js";
import type { FieldValidatorFn, ValidationTrigger } from "../types.js";
import { allMaybe } from "../utils/all-maybe.js";
import { cloneValue, getByPath } from "../utils/path.js";
import { thenMaybe } from "../utils/then-maybe.js";
import { evaluateFieldValidators } from "./evaluate-field-validators.js";
import { markValuePathsValidated } from "./mark-value-paths-validated.js";
import { runFormValidators } from "./run-form-validators.js";
import type { ParsedFieldOutcome, ParsedFormOutcome } from "./types.js";

/**
 * Validates the entire form (form-level schema/validators/warnings plus all registered field
 * validators), cancelling any pending debounced or in-flight field validations and recording
 * coerced output for submission.
 *
 * @template {Record<string, unknown>} TInput - Form input values shape
 * @template TOutput - Validated/coerced output shape
 * @param {FormContext<TInput, TOutput>} ctx - Internal form context
 * @param {ValidationTrigger} [_trigger="submit"] - Trigger event that initiated validation
 * @returns {Promise<boolean>} Resolves to `true` when the form has no field or root errors
 */
export const validateAll = <TInput extends Record<string, unknown>, TOutput>(
  ctx: FormContext<TInput, TOutput>,
  _trigger: ValidationTrigger = "submit",
): Promise<boolean> => {
  if (ctx.disposed) {
    return Promise.resolve(false);
  }

  ctx.formAbortController?.abort();
  ctx.formAbortController = new AbortController();
  const signal = ctx.formAbortController.signal;
  const seq = ++ctx.formValidationSeq;

  for (const record of ctx.fieldRecords.values()) {
    cancelPendingDebounced(record);
    record.abortController?.abort();
    record.abortController = ctx.formAbortController;
    record.seq += 1;
  }

  const currentValues = ctx.valuesState();
  const formTask = runFormValidators(ctx, currentValues, signal);

  const registeredPaths = Array.from(ctx.fieldRecords.keys());
  const fieldTasks = registeredPaths.map((path) => {
    const record = ctx.fieldRecords.get(path)!;
    const val = getByPath(currentValues, path);
    const valTask = record.options.validate
      ? evaluateFieldValidators(record.options.validate, val, currentValues, signal, path)
      : { errors: [], warnings: [] };
    const warnTask = record.options.warn
      ? evaluateFieldValidators(
          record.options.warn as FieldValidatorFn<unknown, TInput>[],
          val,
          currentValues,
          signal,
          path,
        )
      : { errors: [], warnings: [] };
    return allMaybe([valTask, warnTask]) as
      | [ParsedFieldOutcome, ParsedFieldOutcome]
      | Promise<[ParsedFieldOutcome, ParsedFieldOutcome]>;
  });

  const allFieldTask = allMaybe(fieldTasks);
  const anyAsync = isPromLike(formTask) || isPromLike(allFieldTask);

  if (anyAsync) {
    ctx.formValidatingCountState((c) => c + 1);
  }

  const finishAll = ([formOutcome, fieldOutcomes]: [
    ParsedFormOutcome,
    Array<[ParsedFieldOutcome, ParsedFieldOutcome]>,
  ]): boolean => {
    if (anyAsync) {
      ctx.formValidatingCountState((c) => Math.max(0, c - 1));
    }
    if (ctx.disposed || signal.aborted || seq !== ctx.formValidationSeq) {
      return false;
    }

    ctx.formErrors.clear();
    for (const [k, v] of formOutcome.errors.entries()) {
      ctx.formErrors.set(k, v);
    }
    ctx.formWarnings.clear();
    for (const [k, v] of formOutcome.warnings.entries()) {
      ctx.formWarnings.set(k, v);
    }
    ctx.rootErrorState(formOutcome.rootError);

    if (formOutcome.hasCoercedOutput) {
      ctx.lastValidatedOutput = formOutcome.output as TOutput;
    } else {
      ctx.lastValidatedOutput = cloneValue(currentValues) as unknown as TOutput;
    }

    ctx.fieldErrors.clear();
    ctx.fieldWarnings.clear();

    const nextValidated: Record<string, boolean> = { ...ctx.validatedMapState() };
    markValuePathsValidated(currentValues, "", nextValidated);
    for (let i = 0; i < registeredPaths.length; i++) {
      const path = registeredPaths[i]!;
      const [valRes, warnRes] = fieldOutcomes[i]!;
      if (valRes.errors.length > 0) {
        ctx.fieldErrors.set(path, valRes.errors);
      }
      const combinedWarns = [...valRes.warnings, ...warnRes.warnings, ...warnRes.errors];
      if (combinedWarns.length > 0) {
        ctx.fieldWarnings.set(path, combinedWarns);
      }
      nextValidated[path] = true;
    }
    for (const errPath of formOutcome.errors.keys()) {
      nextValidated[errPath] = true;
    }
    ctx.validatedMapState(nextValidated);

    ctx.manualErrors.clear();
    syncErrorsState(ctx);
    syncWarningsState(ctx);

    return Object.keys(ctx.errorsMapState()).length === 0 && !ctx.rootErrorState();
  };

  const combined = allMaybe<ParsedFormOutcome | Array<[ParsedFieldOutcome, ParsedFieldOutcome]>>([
    formTask,
    allFieldTask,
  ]);
  try {
    const outcome = thenMaybe(combined, (res) =>
      finishAll(res as [ParsedFormOutcome, Array<[ParsedFieldOutcome, ParsedFieldOutcome]>]),
    );
    return Promise.resolve(outcome);
  } catch (error) {
    if (anyAsync) {
      ctx.formValidatingCountState((c) => Math.max(0, c - 1));
    }
    return Promise.reject(error);
  }
};
