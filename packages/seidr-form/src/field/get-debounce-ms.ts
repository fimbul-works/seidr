import type { FormContext } from "../context/types.js";
import type { FieldInternalRecord } from "./types.js";

/**
 * Resolves the effective debounce delay in milliseconds for a field, falling back from
 * field-level `debounceMs` to form-level `debounceMs` and then `0`.
 *
 * @template {Record<string, unknown>} TInput - Form input values shape
 * @template TOutput - Validated/coerced output shape
 * @param {FormContext<TInput, TOutput>} ctx - Internal form context
 * @param {FieldInternalRecord<unknown, TInput> | undefined} record - Optional field record
 * @returns {number} Effective debounce delay in milliseconds
 */
export const getDebounceMs = <TInput extends Record<string, unknown>, TOutput>(
  ctx: FormContext<TInput, TOutput>,
  record: FieldInternalRecord<unknown, TInput> | undefined,
): number => record?.options.debounceMs ?? ctx.options.debounceMs ?? 0;
