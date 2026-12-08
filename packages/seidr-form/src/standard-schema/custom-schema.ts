import type { StandardSchemaV1, StandardSchemaV1Result } from "./types.js";

/**
 * Optional tree-shakeable utility wrapping a plain JS sync/async validation function
 * in a Standard Schema v1 object.
 *
 * @template TInput - Input value type
 * @template [TOutput=TInput] - Output value type
 * @param {(value: TInput) => StandardSchemaV1Result<TOutput> | Promise<StandardSchemaV1Result<TOutput>>} validate - Validator callback
 * @returns {StandardSchemaV1<TInput, TOutput>} Standard Schema v1 wrapper
 */
/* @__NO_SIDE_EFFECTS__ */
export const customSchema = <TInput, TOutput = TInput>(
  validate: (value: TInput) => StandardSchemaV1Result<TOutput> | Promise<StandardSchemaV1Result<TOutput>>,
): StandardSchemaV1<TInput, TOutput> => ({
  "~standard": {
    version: 1,
    vendor: "seidr-form",
    validate: (value) => validate(value as TInput),
  },
});
