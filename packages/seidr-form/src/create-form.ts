import { isFn } from "@fimbul-works/hvat";
import { onUnmounted } from "@fimbul-works/seidr";
import { createFieldArray } from "./array/index.js";
import { createFormContext, createFormDerivedState } from "./context/index.js";
import { focusFirstError, getField } from "./field/index.js";
import { createFormProps, destroyForm, resetForm, submitForm } from "./lifecycle/index.js";
import { clearErrors, clearWarnings, setError, setFieldValue, setTouched, setWarning } from "./state/index.js";
import type { CreateFormOptions, FieldPath, FieldPathValue, FormInstance } from "./types.js";
import { cloneValue, getByPath } from "./utils/path.js";
import { validateAll, validateField } from "./validation/index.js";

/**
 * Creates a reactive form controller supporting Standard Schema v1 validation,
 * synchronous and debounced asynchronous validators, non-blocking warnings,
 * native DOM control props, dynamic arrays, and Seidr UI integration.
 *
 * @template {Record<string, unknown>} TInput - Form input values shape
 * @template [TOutput=TInput] - Validated/coerced output shape
 * @param {CreateFormOptions<TInput, TOutput>} options - Form configuration and validation handlers
 * @returns {FormInstance<TInput, TOutput>} Reactive form controller
 */
export const createForm = <TInput extends Record<string, unknown>, TOutput = TInput>(
  options: CreateFormOptions<TInput, TOutput>,
): FormInstance<TInput, TOutput> => {
  const ctx = createFormContext(options);
  const derived = createFormDerivedState(ctx);

  onUnmounted(() => destroyForm(ctx));

  const formInstance: FormInstance<TInput, TOutput> = {
    ...derived,

    field: (path, fieldOptions) => getField(ctx, path, fieldOptions),
    array: (rawPath) => createFieldArray(ctx, rawPath),

    getValue: <P extends FieldPath<TInput> & string>(path: P): FieldPathValue<TInput, P> =>
      getByPath(ctx.valuesState(), path) as FieldPathValue<TInput, P>,
    setValue: (path, next) => setFieldValue(ctx, path, next, "change"),
    setValues: (next) => {
      const resolved = isFn(next) ? next(ctx.valuesState()) : next;
      ctx.valuesState(cloneValue(resolved));
    },

    setError: (rawPath, message) => setError(ctx, rawPath, message),
    clearErrors: (rawPath) => clearErrors(ctx, rawPath),

    setWarning: (rawPath, message) => setWarning(ctx, rawPath, message),
    clearWarnings: (rawPath) => clearWarnings(ctx, rawPath),

    setTouched: (rawPath, touched = true) => setTouched(ctx, rawPath, touched),
    setShowValidState: (show) => {
      ctx.showValidStateState(show);
    },

    validate: (trigger = "submit") => validateAll(ctx, trigger),
    validateField: (rawPath, trigger = "change") => validateField(ctx, rawPath, trigger),

    submit: (event) => submitForm(ctx, formInstance, undefined, undefined, event),
    handleSubmit: (onValid, onInvalid) => (event) => submitForm(ctx, formInstance, onValid, onInvalid, event),

    reset: (nextInitialValues) => resetForm(ctx, nextInitialValues),
    focusFirstError: () => focusFirstError(ctx),
    formProps: () => createFormProps(ctx, formInstance),
    destroy: () => destroyForm(ctx),
  };

  return formInstance;
};
