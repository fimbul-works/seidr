import { isArr, isFn, isNum, isObj, isSym } from "@fimbul-works/hvat";
import type { FormPath } from "./types.js";

/** Path segment object defined by Standard Schema v1. */
export interface StandardSchemaV1PathSegment {
  readonly key: PropertyKey;
}

/** Validation issue returned by a Standard Schema v1 validator. */
export interface StandardSchemaV1Issue {
  readonly message: string;
  readonly path?: ReadonlyArray<PropertyKey | StandardSchemaV1PathSegment> | undefined;
}

/** Success result returned by a Standard Schema v1 validator. */
export interface StandardSchemaV1SuccessResult<Output> {
  readonly value: Output;
  readonly issues?: undefined;
}

/** Failure result returned by a Standard Schema v1 validator. */
export interface StandardSchemaV1FailureResult {
  readonly issues: ReadonlyArray<StandardSchemaV1Issue>;
}

/** Union result type returned by a Standard Schema v1 validator. */
export type StandardSchemaV1Result<Output> = StandardSchemaV1SuccessResult<Output> | StandardSchemaV1FailureResult;

/** Options accepted by Standard Schema v1 `validate()`. */
export interface StandardSchemaV1Options {
  readonly libraryOptions?: Record<string, unknown> | undefined;
}

/** Type metadata stored on a Standard Schema v1 descriptor. */
export interface StandardSchemaV1Types<Input = unknown, Output = Input> {
  readonly input: Input;
  readonly output: Output;
}

/** The `~standard` property contract for Standard Schema v1 libraries. */
export interface StandardSchemaV1Props<Input = unknown, Output = Input> {
  readonly version: 1;
  readonly vendor: string;
  readonly validate: (
    value: unknown,
    options?: StandardSchemaV1Options,
  ) => StandardSchemaV1Result<Output> | Promise<StandardSchemaV1Result<Output>>;
  readonly types?: StandardSchemaV1Types<Input, Output> | undefined;
}

/** Structural interface implemented by Zod, Valibot, ArkType, and other Standard Schema v1 validators. */
export interface StandardSchemaV1<Input = unknown, Output = Input> {
  readonly "~standard": StandardSchemaV1Props<Input, Output>;
}

/** Infers the input type of a Standard Schema v1 validator. */
export type InferSchemaInput<TSchema extends StandardSchemaV1> = NonNullable<TSchema["~standard"]["types"]>["input"];

/** Infers the output type of a Standard Schema v1 validator. */
export type InferSchemaOutput<TSchema extends StandardSchemaV1> = NonNullable<TSchema["~standard"]["types"]>["output"];

const isStandardSchemaObject = (value: unknown): value is StandardSchemaV1 =>
  isObj(value) &&
  "~standard" in value &&
  isObj(value["~standard"]) &&
  "validate" in value["~standard"] &&
  isFn(value["~standard"].validate);

/**
 * Converts a Standard Schema issue path into a dot-joined lookup key (`""` for root issues).
 *
 * @param {ReadonlyArray<PropertyKey | StandardSchemaV1PathSegment> | undefined} path - Issue path segments
 * @returns {string} Dot-joined path key
 */
export const issuePathToKey = (path?: ReadonlyArray<PropertyKey | StandardSchemaV1PathSegment>): string => {
  if (!path || path.length === 0) {
    return "";
  }
  const parts: string[] = [];
  for (const segment of path) {
    const key = isObj(segment) && "key" in segment ? segment.key : segment;
    parts.push(isSym(key) ? (key.description ?? String(key)) : String(key));
  }
  return parts.join(".");
};

const unwrapContainerSchema = (schema: unknown): Record<string, unknown> | undefined => {
  let current = schema;
  for (let i = 0; i < 8 && isObj(current); i++) {
    const rec = current as Record<string, unknown>;
    if ("wrapped" in rec && rec.wrapped) {
      current = rec.wrapped;
      continue;
    }
    if (isFn(rec.unwrap)) {
      current = (rec.unwrap as () => unknown)();
      continue;
    }
    return rec;
  }
  return isObj(current) ? (current as Record<string, unknown>) : undefined;
};

/**
 * Optional tree-shakeable utility that extracts a child Standard Schema from Zod or Valibot
 * object/array containers along `path` for isolated single-field validation.
 *
 * @param {unknown} schema - Root or nested schema
 * @param {FormPath} path - Segment tuple path to extract
 * @returns {StandardSchemaV1 | undefined} Extracted field schema if supported and present
 */
export const extractFieldSchema = (schema: unknown, path: FormPath): StandardSchemaV1 | undefined => {
  let current: unknown = schema;
  for (const segment of path) {
    const container = unwrapContainerSchema(current);
    if (!container) {
      return undefined;
    }
    if (isNum(segment)) {
      if ("element" in container) {
        current = container.element;
        continue;
      }
      if ("item" in container) {
        current = container.item;
        continue;
      }
      if (isArr(container.items)) {
        current = container.items[segment];
        continue;
      }
      return undefined;
    }
    const shape = isObj(container.shape)
      ? (container.shape as Record<string, unknown>)
      : isObj(container.entries)
        ? (container.entries as Record<string, unknown>)
        : undefined;
    if (!shape) {
      return undefined;
    }
    current = shape[segment];
  }
  return isStandardSchemaObject(current) ? current : undefined;
};

/**
 * Optional tree-shakeable utility wrapping a plain JS sync/async validation function
 * in a Standard Schema v1 object.
 *
 * @template TInput - Input value type
 * @template [TOutput=TInput] - Output value type
 * @param {(value: TInput) => StandardSchemaV1Result<TOutput> | Promise<StandardSchemaV1Result<TOutput>>} validate - Validator callback
 * @returns {StandardSchemaV1<TInput, TOutput>} Standard Schema v1 wrapper
 */
export const customSchema = <TInput, TOutput = TInput>(
  validate: (value: TInput) => StandardSchemaV1Result<TOutput> | Promise<StandardSchemaV1Result<TOutput>>,
): StandardSchemaV1<TInput, TOutput> => ({
  "~standard": {
    version: 1,
    vendor: "seidr-form",
    validate: (value) => validate(value as TInput),
  },
});
