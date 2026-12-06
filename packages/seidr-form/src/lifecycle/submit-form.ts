import { isFn, isPromLike } from "@fimbul-works/hvat";
import type { FormContext } from "../context/types.js";
import { focusFirstError } from "../field/focus-first-error.js";
import type { FormInstance } from "../types.js";
import { cloneValue } from "../utils/path.js";
import { validateAll } from "../validation/validate-all.js";

/**
 * Executes full form submission: optionally prevents default on the DOM event, increments
 * `submitCount`, validates all fields and form validators, focuses the first error (when enabled)
 * or invokes `onValid` / `options.onSubmit` with coerced output while managing `isSubmitting`.
 *
 * @template {Record<string, unknown>} TInput - Form input values shape
 * @template TOutput - Validated/coerced output shape
 * @param {FormContext<TInput, TOutput>} ctx - Internal form context
 * @param {FormInstance<TInput, TOutput>} formInstance - Public form controller passed to callbacks
 * @param {(values: TOutput, form: FormInstance<TInput, TOutput>) => void | Promise<void>} [onValid] - Override success handler
 * @param {(errors: Readonly<Record<string, string[]>>, form: FormInstance<TInput, TOutput>) => void} [onInvalid] - Override failure handler
 * @param {Event} [event] - Optional DOM submit event
 * @returns {Promise<TOutput | undefined>} Resolves with validated output on success, or `undefined` when invalid/disposed
 */
export const submitForm = <TInput extends Record<string, unknown>, TOutput>(
  ctx: FormContext<TInput, TOutput>,
  formInstance: FormInstance<TInput, TOutput>,
  onValid?: (values: TOutput, form: FormInstance<TInput, TOutput>) => void | Promise<void>,
  onInvalid?: (errors: Readonly<Record<string, string[]>>, form: FormInstance<TInput, TOutput>) => void,
  event?: Event,
): Promise<TOutput | undefined> => {
  if (event && isFn(event.preventDefault)) {
    event.preventDefault();
  }
  if (ctx.disposed) {
    return Promise.resolve(undefined);
  }

  ctx.submitCountState((c) => c + 1);
  ctx.isSubmittingState(true);

  let validationTask: Promise<boolean>;
  try {
    validationTask = validateAll(ctx, "submit");
  } catch (err) {
    ctx.isSubmittingState(false);
    throw err;
  }

  const validHandler = onValid ?? ctx.options.onSubmit;
  const invalidHandler = onInvalid ?? ctx.options.onError;

  const finalize = (valid: boolean): TOutput | undefined | Promise<TOutput | undefined> => {
    if (ctx.disposed) {
      ctx.isSubmittingState(false);
      return undefined;
    }

    if (!valid) {
      ctx.isSubmittingState(false);
      if (ctx.options.focusOnError ?? true) {
        focusFirstError(ctx);
      }
      invalidHandler?.(ctx.errorsMapState(), formInstance);
      return undefined;
    }

    const output = (ctx.lastValidatedOutput ?? cloneValue(ctx.valuesState())) as TOutput;
    if (!validHandler) {
      ctx.isSubmittingState(false);
      return output;
    }

    try {
      const submitRes = validHandler(output, formInstance);
      if (isPromLike(submitRes)) {
        return submitRes.then(
          () => {
            ctx.isSubmittingState(false);
            return output;
          },
          (err) => {
            ctx.isSubmittingState(false);
            throw err;
          },
        );
      }
      ctx.isSubmittingState(false);
      return output;
    } catch (err) {
      ctx.isSubmittingState(false);
      throw err;
    }
  };

  return validationTask.then(finalize, (err) => {
    ctx.isSubmittingState(false);
    throw err;
  });
};
