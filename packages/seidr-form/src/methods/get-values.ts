import { INTERNAL } from "../constants.js";
import { collectFormValues } from "../internal/index.js";
import type { FormInstance } from "../types.js";

/**
 * Returns the full current form values object by combining base values and registered fields.
 *
 * @template {Record<string, unknown>} TInput
 * @template TOutput
 * @param {FormInstance<TInput, TOutput>} form - Form instance
 * @returns {TInput} Current form values
 */
export const getValues = <TInput extends Record<string, unknown>, TOutput>(
  form: FormInstance<TInput, TOutput>,
): TInput => collectFormValues(form[INTERNAL]);
