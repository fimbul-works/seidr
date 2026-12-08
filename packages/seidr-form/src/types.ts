import type { DerivedValue, Ref, Value } from "@fimbul-works/seidr";
import type { StandardSchemaV1 } from "./standard-schema/index.js";

/** Internal store key matching Formisch's lightweight brand pattern. */
export declare const INTERNAL_SYMBOL: unique symbol;
export type InternalKey = "~internal";

/** Valid segment inside a form tuple path. */
export type PathSegment = string | number;

/** Tuple path addressing a nested field or array item. */
export type FormPath = readonly PathSegment[];

/** Validation state matching `@fimbul-works/seidr-ui`'s `ValidationState`. */
export type ValidationState = "valid" | "invalid";

/** Form validation timing mode. */
export type ValidationMode = "submit" | "input" | "change" | "blur" | "focus";

/** DOM/imperative events that can trigger field validation. */
export type FieldValidationTrigger = "input" | "change" | "blur" | "focus";

type Primitive =
  | string
  | number
  | boolean
  | bigint
  | symbol
  | null
  | undefined
  | Date
  | RegExp
  | File
  | Blob
  | FileList
  | ((...args: never[]) => unknown);

type PrevDepth = [never, 0, 1, 2, 3, 4, 5];

/** Recursive union of valid tuple paths for `T` (depth-capped for TypeScript compiler safety). */
export type FieldPath<T, Depth extends number = 4> = [Depth] extends [never]
  ? never
  : NonNullable<T> extends Primitive
    ? never
    : NonNullable<T> extends readonly (infer Item)[]
      ? readonly [number] | (Item extends Primitive ? never : readonly [number, ...FieldPath<Item, PrevDepth[Depth]>])
      : NonNullable<T> extends Record<string, unknown>
        ? {
            [K in keyof NonNullable<T> & (string | number)]: NonNullable<NonNullable<T>[K]> extends Primitive
              ? readonly [K]
              : readonly [K] | readonly [K, ...FieldPath<NonNullable<T>[K], PrevDepth[Depth]>];
          }[keyof NonNullable<T> & (string | number)]
        : never;

/** Extracts the value type at tuple path `P` within `T`. */
export type FieldPathValue<T, P extends FormPath> = P extends readonly [infer Head, ...infer Tail extends FormPath]
  ? Head extends keyof NonNullable<T>
    ? FieldPathValue<NonNullable<T>[Head], Tail>
    : NonNullable<T> extends readonly (infer Item)[]
      ? Head extends number
        ? FieldPathValue<Item, Tail>
        : unknown
      : unknown
  : T;

/** Helper distributing `FieldPathValue` across array path candidates. */
export type ArrayFieldPath<T> = {
  [P in FieldPath<T> as NonNullable<FieldPathValue<T, P>> extends readonly unknown[] ? 1 : never]: P;
} extends infer M
  ? M[keyof M] & FormPath
  : never;

type FilterArrayPaths<T, P> = P extends FormPath
  ? NonNullable<FieldPathValue<T, P>> extends readonly unknown[]
    ? P
    : never
  : never;

/** Valid tuple paths within `T` whose values are arrays. */
export type ArrayPath<T> = FilterArrayPaths<T, FieldPath<T>>;

/** Extracts the element type from an array or optional array type. */
export type ArrayElement<T> = NonNullable<T> extends readonly (infer Item)[] ? Item : never;

/** Structured validation error stored on `FormState.errors` (`path` is omitted for root-level errors). */
export interface FormError {
  readonly message: string;
  readonly path?: FormPath;
}

/** Reactive form-level state held in a single `Value`. */
export interface FormState {
  readonly isSubmitting: boolean;
  readonly isSubmitted: boolean;
  readonly isValidating: boolean;
  readonly errors: FormError[];
}

/** Reactive per-field state held in a single `Value`. */
export interface FieldState<T = unknown> {
  readonly value: T;
  readonly initialValue: T;
  readonly isTouched: boolean;
  readonly errors: string[];
}

/** Unified DOM props returned on every field handle. */
export interface FieldProps {
  readonly name: string;
  readonly autofocus: boolean;
  readonly ref: Ref<HTMLElement>;
  readonly onfocus: (event: FocusEvent) => void;
  readonly onblur: (event: FocusEvent) => void;
  readonly oninput: (event: Event) => void;
  readonly onchange: (event: Event) => void;
}

/** Configuration options for `createForm`. */
export interface CreateFormOptions<TInput extends Record<string, unknown> = Record<string, unknown>, TOutput = TInput> {
  /** Standard Schema v1 validator (`schema["~standard"].validate`). */
  schema: StandardSchemaV1<TInput, TOutput>;
  /** Initial form values (all omitted fields default to `undefined`). */
  initialValues?: Partial<TInput> | undefined;
  /** Initial validation trigger (default `"submit"`). */
  validateOn?: ValidationMode | undefined;
  /** Revalidation trigger once submitted or holding errors (default `"input"`). */
  revalidateOn?: ValidationMode | undefined;
  /** Focus the first invalid field when submission fails (default `true`). */
  focusOnError?: boolean | undefined;
}

/** Per-field options passed to `createField`. */
export interface FieldOptions<TValue = unknown> {
  /** Optional isolated sub-schema for single-field validation. */
  schema?: StandardSchemaV1<TValue, unknown> | undefined;
  /** Per-field override for initial validation timing. */
  validateOn?: ValidationMode | undefined;
  /** Per-field override for revalidation timing. */
  revalidateOn?: ValidationMode | undefined;
  /** Fallback default value when `initialValues` has `undefined` at `path`. */
  defaultValue?: TValue | undefined;
}

/** Public handle returned by `createField`. */
export interface FieldHandle<TValue = unknown, TPath extends FormPath = FormPath> {
  readonly [key: string]: unknown;
  readonly "~internal": InternalFieldStore<TValue>;
  readonly path: TPath;
  readonly state: DerivedValue<FieldState<TValue>>;
  readonly props: FieldProps;
}

/** Stable entry descriptor returned inside `FieldArrayHandle.items` for Seidr `List`. */
export interface FieldArrayEntry {
  readonly key: string;
  readonly index: number;
}

/** Public handle returned by `createFieldArray`. */
export interface FieldArrayHandle<TPath extends FormPath = FormPath> {
  readonly path: TPath;
  readonly items: DerivedValue<FieldArrayEntry[]>;
}

/** Public handle returned by `createForm`. */
export interface FormInstance<TInput extends Record<string, unknown> = Record<string, unknown>, TOutput = TInput> {
  readonly "~internal": InternalFormStore<TInput, TOutput>;
  readonly state: DerivedValue<FormState>;
  readonly fields: ReadonlyMap<string, FieldHandle<unknown>>;
}

/** Props spreadable onto a native `<form>` via `formProps()`. */
export interface FormElementProps {
  readonly noValidate: true;
  readonly onsubmit: (event: SubmitEvent) => void;
  readonly ref: Ref<HTMLFormElement>;
}

/** @internal Internal reactive store for a single field. */
export interface InternalFieldStore<TValue = unknown> {
  form: FormInstance<Record<string, unknown>, unknown>;
  path: FormPath;
  key: string;
  schema: StandardSchemaV1<TValue, unknown> | undefined;
  validateOn: ValidationMode | undefined;
  revalidateOn: ValidationMode | undefined;
  state: Value<FieldState<TValue>>;
  initialElements: HTMLElement[];
  elements: HTMLElement[];
  validationId: number;
}

/** @internal Internal reactive key list store for a dynamic array. */
export interface InternalArrayStore {
  path: FormPath;
  key: string;
  items: Value<FieldArrayEntry[]>;
  nextId: number;
}

/** @internal Stored error entry for a field path (registered or unregistered). */
export interface PendingFieldError {
  path: FormPath;
  errors: string[];
}

/** @internal Internal form coordinator store. */
export interface InternalFormStore<TInput extends Record<string, unknown> = Record<string, unknown>, TOutput = TInput> {
  id: string;
  seq: number;
  schema: StandardSchemaV1<TInput, TOutput>;
  initialValues: Partial<TInput>;
  values: Record<string, unknown>;
  validateOn: ValidationMode;
  revalidateOn: ValidationMode;
  focusOnError: boolean;
  validationId: number;
  submissionId: number;
  element: HTMLFormElement | null;
  state: Value<FormState>;
  fieldStores: Map<string, InternalFieldStore<unknown>>;
  handles: Map<string, FieldHandle<unknown>>;
  arrayStores: Map<string, InternalArrayStore>;
  rootErrors: string[];
  pendingErrors: Map<string, PendingFieldError>;
}
