import { isFn } from "@fimbul-works/hvat";
import type { FormContext } from "../context/types.js";
import type { FormElementProps, FormInstance } from "../types.js";
import { resetForm } from "./reset-form.js";
import { submitForm } from "./submit-form.js";

/**
 * Creates the native `<form>` element prop bundle (`noValidate`, `onsubmit`, `onreset`)
 * wired to `submitForm` and `resetForm`.
 *
 * @template {Record<string, unknown>} TInput - Form input values shape
 * @template TOutput - Validated/coerced output shape
 * @param {FormContext<TInput, TOutput>} ctx - Internal form context
 * @param {FormInstance<TInput, TOutput>} formInstance - Public form controller
 * @returns {FormElementProps} Props spreadable onto a native `<form>` element
 */
export const createFormProps = <TInput extends Record<string, unknown>, TOutput>(
  ctx: FormContext<TInput, TOutput>,
  formInstance: FormInstance<TInput, TOutput>,
): FormElementProps => ({
  noValidate: true,
  onsubmit: (e) => {
    void submitForm(ctx, formInstance, undefined, undefined, e);
  },
  onreset: (e) => {
    if (isFn(e.preventDefault)) {
      e.preventDefault();
    }
    resetForm(ctx);
  },
});
