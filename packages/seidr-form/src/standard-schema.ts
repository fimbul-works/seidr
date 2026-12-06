import { isFn, isObj } from "@fimbul-works/hvat";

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

/**
 * Runtime type guard checking whether a value implements Standard Schema v1.
 *
 * @param {unknown} value - Candidate validator value
 * @returns {boolean} True when the value exposes a Standard Schema v1 `validate` function
 */
export const isStandardSchema = (value: unknown): value is StandardSchemaV1 => {
  if (!isObj(value) || !("~standard" in value)) {
    return false;
  }
  const std = value["~standard"];
  return isObj(std) && "version" in std && std.version === 1 && "validate" in std && isFn(std.validate);
};

/**
 * Converts a Standard Schema issue path into a normalized dot-separated field path.
 *
 * @param {ReadonlyArray<PropertyKey | StandardSchemaV1PathSegment> | undefined} path - Issue path segments
 * @returns {string} Dot-separated path (`""` for root-level issues)
 */
export const issuePathToDotPath = (path?: ReadonlyArray<PropertyKey | StandardSchemaV1PathSegment>): string => {
  if (!path || path.length === 0) {
    return "";
  }
  return path
    .map((segment) => {
      const key = isObj(segment) && "key" in segment ? segment.key : segment;
      return typeof key === "symbol" ? (key.description ?? String(key)) : String(key);
    })
    .filter((part) => part.length > 0)
    .join(".");
};
