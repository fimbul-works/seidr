import { INTERNAL } from "../constants.js";
import type { FormInstance } from "../types.js";

/**
 * Programmatically submits the `<form>` element bound via `formProps()`.
 *
 * @template {Record<string, unknown>} TInput
 * @template TOutput
 * @param {FormInstance<TInput, TOutput>} form - Form instance
 */
export const submit = <TInput extends Record<string, unknown>, TOutput>(form: FormInstance<TInput, TOutput>): void => {
  form[INTERNAL].element?.requestSubmit();
};
