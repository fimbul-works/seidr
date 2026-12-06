import type {
  DerivedValue,
  ObservableValue,
  ReactiveValue,
  Ref,
  RefTarget,
  SeidrElementProps,
  SeidrElementTagNameMap,
} from "@fimbul-works/seidr";
import type { StandardSchemaV1 } from "./standard-schema.js";

/** Validation state matching `@fimbul-works/seidr-ui`'s `ValidationState`. */
export type ValidationState = "valid" | "invalid";

/** Lifecycle events that can trigger field or form validation. */
export type ValidationTrigger = "submit" | "blur" | "change" | "input" | "mount";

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

type PrevDepth = [never, 0, 1, 2, 3, 4, 5, 6];

/** Recursive union of valid dot-separated paths for `T` (depth-capped for TypeScript compiler safety). */
export type FieldPath<T, Depth extends number = 5> = [Depth] extends [never]
  ? never
  : NonNullable<T> extends Primitive
    ? never
    : NonNullable<T> extends readonly (infer Item)[]
      ? `${number}` | (Item extends Primitive ? never : `${number}.${FieldPath<Item, PrevDepth[Depth]>}`)
      : NonNullable<T> extends Record<string, unknown>
        ? {
            [K in keyof NonNullable<T> & (string | number)]: NonNullable<NonNullable<T>[K]> extends Primitive
              ? `${K}`
              : `${K}` | `${K}.${FieldPath<NonNullable<T>[K], PrevDepth[Depth]>}`;
          }[keyof NonNullable<T> & (string | number)]
        : never;

type PathHead<P extends string> = P extends `${infer Head}.${infer Rest}` ? [Head, Rest] : [P, never];

type LookupKey<T, K extends string> =
  NonNullable<T> extends readonly (infer Item)[]
    ? K extends `${number}`
      ? Item
      : undefined
    : K extends keyof NonNullable<T>
      ? NonNullable<T>[K]
      : `${K}` extends keyof NonNullable<T>
        ? NonNullable<T>[`${K}`]
        : K extends `${infer N extends number}`
          ? N extends keyof NonNullable<T>
            ? NonNullable<T>[N]
            : undefined
          : undefined;

/** Extracts the value type at dot path `P` within `T`. */
export type FieldPathValue<T, P extends string> =
  PathHead<P> extends [infer Head extends string, infer Rest]
    ? [Rest] extends [never]
      ? LookupKey<T, Head>
      : FieldPathValue<LookupKey<T, Head>, Rest & string>
    : unknown;

/** Union of field paths within `T` whose values are arrays. */
export type ArrayFieldPath<T> = {
  [P in FieldPath<T> & string]: NonNullable<FieldPathValue<T, P>> extends readonly unknown[] ? P : never;
}[FieldPath<T> & string];

/** Extracts the element type from an array (or optional array) type. */
export type ArrayElement<T> = NonNullable<T> extends readonly (infer Item)[] ? Item : never;

/** Context supplied to custom field validators and warning checks. */
export interface ValidatorContext<TValues extends Record<string, unknown> = Record<string, unknown>> {
  readonly values: TValues;
  readonly signal: AbortSignal;
  readonly path: string;
}

/** Structured outcome returned by custom validators that emit errors and/or non-blocking warnings. */
export interface FieldValidationResult {
  error?: string | undefined;
  warning?: string | undefined;
}

/** Return shape accepted from custom field validator functions. */
export type FieldValidatorResult = string | null | undefined | void | FieldValidationResult;

/** Custom synchronous or asynchronous validator function for a single field. */
export type FieldValidatorFn<TValue = unknown, TValues extends Record<string, unknown> = Record<string, unknown>> = (
  value: TValue,
  ctx: ValidatorContext<TValues>,
) => FieldValidatorResult | Promise<FieldValidatorResult>;

/** Validator accepted for an individual field: either a Standard Schema validator or a callback function. */
export type FieldValidator<TValue = unknown, TValues extends Record<string, unknown> = Record<string, unknown>> =
  | StandardSchemaV1<TValue, TValue>
  | FieldValidatorFn<TValue, TValues>;

/** Context supplied to form-level custom validation callbacks. */
export interface FormValidatorContext {
  readonly signal: AbortSignal;
}

/** Structured outcome returned by form-level validators or warning evaluators. */
export interface FormValidationResult<TOutput = unknown> {
  errors?: Record<string, string | string[]> | undefined;
  warnings?: Record<string, string | string[]> | undefined;
  rootError?: string | undefined;
  values?: TOutput | undefined;
}

/** Return shape accepted from form-level validator functions. */
export type FormValidatorFn<TInput extends Record<string, unknown> = Record<string, unknown>, TOutput = TInput> = (
  values: TInput,
  ctx: FormValidatorContext,
) =>
  | FormValidationResult<TOutput>
  | Record<string, string | undefined>
  | null
  | undefined
  | void
  | Promise<FormValidationResult<TOutput> | Record<string, string | undefined> | null | undefined | void>;

/** Configuration options for `createForm`. */
export interface CreateFormOptions<TInput extends Record<string, unknown> = Record<string, unknown>, TOutput = TInput> {
  /** Initial form values snapshot (cloned internally on creation and `reset`). */
  initialValues: TInput;
  /** Optional Standard Schema v1 validator (e.g. Zod, Valibot, ArkType). */
  schema?: StandardSchemaV1<TInput, TOutput> | undefined;
  /** Optional custom form-level validator run alongside or without `schema`. */
  validate?: FormValidatorFn<TInput, TOutput> | undefined;
  /** Optional non-blocking form-level warning check (e.g. weak password feedback). */
  warn?: FormValidatorFn<TInput, unknown> | undefined;
  /** When validation runs before a field has been touched/submitted (default `"submit"`). */
  validateOn?: ValidationTrigger | ValidationTrigger[] | undefined;
  /** When validation re-runs after a field has an error or was validated (default `"change"`). */
  revalidateOn?: ValidationTrigger | ValidationTrigger[] | undefined;
  /** Default debounce delay in milliseconds for field/form validation (default `0`, immediate). */
  debounceMs?: number | undefined;
  /** Whether fields with no errors display `"valid"` once validated (default `true`). */
  showValidState?: boolean | undefined;
  /** Whether failed submits automatically focus the first invalid field (default `true`). */
  focusOnError?: boolean | undefined;
  /** Handler invoked on valid form submission with coerced/validated output values. */
  onSubmit?: ((values: TOutput, form: FormInstance<TInput, TOutput>) => void | Promise<void>) | undefined;
  /** Handler invoked when submission fails validation. */
  onError?: ((errors: Readonly<Record<string, string[]>>, form: FormInstance<TInput, TOutput>) => void) | undefined;
}

/** Per-field configuration passed to `form.field(name, options)`. */
export interface FieldOptions<TValue = unknown, TValues extends Record<string, unknown> = Record<string, unknown>> {
  /** Per-field validator or list of validators (Standard Schema or callback). */
  validate?: FieldValidator<TValue, TValues> | FieldValidator<TValue, TValues>[] | undefined;
  /** Non-blocking warning validator or list of warning validators. */
  warn?: FieldValidatorFn<TValue, TValues> | FieldValidatorFn<TValue, TValues>[] | undefined;
  /** Overrides form-level `validateOn` for this field. */
  validateOn?: ValidationTrigger | ValidationTrigger[] | undefined;
  /** Overrides form-level `revalidateOn` for this field. */
  revalidateOn?: ValidationTrigger | ValidationTrigger[] | undefined;
  /** Overrides form-level `debounceMs` for this field. */
  debounceMs?: number | undefined;
  /** Overrides form-level `showValidState` for this field when defined. */
  showValidState?: boolean | undefined;
  /** Fallback default value used when the field value is `undefined`. */
  defaultValue?: TValue | undefined;
}

/** Shared DOM accessibility and validation attributes returned by native prop builders. */
export type BaseControlDomProps<K extends keyof SeidrElementTagNameMap = keyof SeidrElementTagNameMap> = {
  name: ReactiveValue<string>;
  ariaInvalid: DerivedValue<"true" | undefined>;
  dataInvalid: DerivedValue<"" | undefined>;
  dataValid: DerivedValue<"" | undefined>;
  ref: RefTarget<SeidrElementTagNameMap[K]>;
  onblur: (event: FocusEvent) => void;
};

/** Props spreadable onto native `<input>` elements. */
export type NativeInputProps = BaseControlDomProps<"input"> & {
  value: DerivedValue<string>;
  oninput: (event: Event) => void;
  onchange: (event: Event) => void;
};

/** Props spreadable onto native `<textarea>` elements. */
export type NativeTextAreaProps = BaseControlDomProps<"textarea"> & {
  value: DerivedValue<string>;
  oninput: (event: Event) => void;
  onchange: (event: Event) => void;
};

/** Props spreadable onto native `<select>` elements. */
export type NativeSelectProps = BaseControlDomProps<"select"> & {
  value: DerivedValue<string>;
  onchange: (event: Event) => void;
};

/** Props spreadable onto native `<input type="checkbox">` elements. */
export type NativeCheckboxProps = BaseControlDomProps<"input"> & {
  type: "checkbox";
  checked: DerivedValue<boolean>;
  onchange: (event: Event) => void;
};

/** Props spreadable onto native `<input type="radio">` elements. */
export type NativeRadioProps = BaseControlDomProps<"input"> & {
  type: "radio";
  value: string;
  checked: DerivedValue<boolean>;
  onchange: (event: Event) => void;
};

/** Generic two-way prop bundle for custom controls supporting `value` and `onChange`. */
export type GenericBindProps<TValue, K extends keyof SeidrElementTagNameMap = keyof SeidrElementTagNameMap> = {
  name: ReactiveValue<string>;
  value: DerivedValue<TValue>;
  onChange: (nextValue: TValue) => void;
  validationState: DerivedValue<ValidationState | undefined>;
  errorMessage: DerivedValue<string | undefined>;
  ariaInvalid: DerivedValue<"true" | undefined>;
  dataInvalid: DerivedValue<"" | undefined>;
  dataValid: DerivedValue<"" | undefined>;
  ref: RefTarget<SeidrElementTagNameMap[K]>;
  onblur: (event: FocusEvent) => void;
};

/** Props spreadable onto a native `<form>` element. */
export type FormElementProps = {
  noValidate: true;
  onsubmit: (event: SubmitEvent) => void;
  onreset: (event: Event) => void;
};

/** Reactive handle and imperative helpers for an individual form field. */
export interface FieldHandle<TValue = unknown, _TInput extends Record<string, unknown> = Record<string, unknown>> {
  readonly name: string;
  readonly value: DerivedValue<TValue>;
  readonly stringValue: DerivedValue<string>;
  readonly initialValue: DerivedValue<TValue>;
  readonly error: DerivedValue<string | undefined>;
  readonly errors: DerivedValue<string[]>;
  readonly warning: DerivedValue<string | undefined>;
  readonly warnings: DerivedValue<string[]>;
  readonly validationState: DerivedValue<ValidationState | undefined>;
  readonly isInvalid: DerivedValue<boolean>;
  readonly isValid: DerivedValue<boolean>;
  readonly showValidState: DerivedValue<boolean>;
  readonly isTouched: DerivedValue<boolean>;
  readonly isDirty: DerivedValue<boolean>;
  readonly isValidating: DerivedValue<boolean>;
  readonly ref: Ref<HTMLElement>;

  readonly setValue: (next: TValue | ((prev: TValue) => TValue)) => void;
  readonly setError: (message: string | string[] | undefined) => void;
  readonly setWarning: (message: string | string[] | undefined) => void;
  readonly setTouched: (touched?: boolean) => void;
  readonly clearErrors: () => void;
  readonly clearWarnings: () => void;
  readonly validate: (trigger?: ValidationTrigger) => Promise<boolean>;
  readonly reset: (nextValue?: TValue) => void;
  readonly focus: () => boolean;
  readonly handleBlur: () => void;

  readonly inputProps: () => NativeInputProps;
  readonly textareaProps: () => NativeTextAreaProps;
  readonly selectProps: () => NativeSelectProps;
  readonly checkboxProps: () => NativeCheckboxProps;
  readonly radioProps: (radioValue: string) => NativeRadioProps;
  readonly bindProps: <K extends keyof SeidrElementTagNameMap = keyof SeidrElementTagNameMap>() => GenericBindProps<
    TValue,
    K
  >;
  readonly createElementRef: <K extends keyof SeidrElementTagNameMap = keyof SeidrElementTagNameMap>() => Ref<
    SeidrElementTagNameMap[K]
  >;

  /** @internal Register DOM element for `focusOnError` tracking. */
  readonly registerElement: (el: HTMLElement | null) => void;
  /** @internal Handle DOM input-style text events without committing `"change"` blur/change semantics prematurely. */
  readonly notifyInput: () => void;
  /** @internal Handle value-commit events (`"change"`). */
  readonly notifyChange: () => void;
}

/** Tracked item descriptor yielded by `FieldArrayHandle.entries`. */
export interface FieldArrayEntry<TItem> {
  readonly key: string;
  readonly index: number;
  readonly value: TItem;
}

/** Reactive handle and structural mutators for an array field. */
export interface FieldArrayHandle<TItem = unknown, TInput extends Record<string, unknown> = Record<string, unknown>> {
  readonly name: string;
  readonly items: DerivedValue<TItem[]>;
  readonly entries: DerivedValue<FieldArrayEntry<TItem>[]>;
  readonly length: DerivedValue<number>;
  readonly error: DerivedValue<string | undefined>;
  readonly errors: DerivedValue<string[]>;
  readonly warning: DerivedValue<string | undefined>;
  readonly warnings: DerivedValue<string[]>;
  readonly validationState: DerivedValue<ValidationState | undefined>;

  readonly append: (item: TItem) => void;
  readonly prepend: (item: TItem) => void;
  readonly insert: (index: number, item: TItem) => void;
  readonly remove: (index: number) => void;
  readonly swap: (indexA: number, indexB: number) => void;
  readonly move: (from: number, to: number) => void;
  readonly replace: (items: TItem[]) => void;
  readonly clear: () => void;
  readonly field: <K extends FieldPath<TItem> & string>(
    index: number | ObservableValue<number>,
    subPath: K,
    options?: FieldOptions<FieldPathValue<TItem, K>, TInput>,
  ) => FieldHandle<FieldPathValue<TItem, K>, TInput>;
}

/** Form controller returned by `createForm`. */
export interface FormInstance<TInput extends Record<string, unknown> = Record<string, unknown>, TOutput = TInput> {
  readonly values: DerivedValue<TInput>;
  readonly initialValues: DerivedValue<TInput>;
  readonly errors: DerivedValue<Record<string, string[]>>;
  readonly warnings: DerivedValue<Record<string, string[]>>;
  readonly rootError: DerivedValue<string | undefined>;
  readonly isValid: DerivedValue<boolean>;
  readonly isDirty: DerivedValue<boolean>;
  readonly isTouched: DerivedValue<boolean>;
  readonly isValidating: DerivedValue<boolean>;
  readonly isSubmitting: DerivedValue<boolean>;
  readonly submitCount: DerivedValue<number>;
  readonly isSubmitted: DerivedValue<boolean>;
  readonly showValidState: DerivedValue<boolean>;

  readonly field: <P extends FieldPath<TInput> & string>(
    path: P,
    options?: FieldOptions<FieldPathValue<TInput, P>, TInput>,
  ) => FieldHandle<FieldPathValue<TInput, P>, TInput>;
  readonly array: <P extends ArrayFieldPath<TInput> & string>(
    path: P,
  ) => FieldArrayHandle<ArrayElement<FieldPathValue<TInput, P>>, TInput>;

  readonly getValue: <P extends FieldPath<TInput> & string>(path: P) => FieldPathValue<TInput, P>;
  readonly setValue: <P extends FieldPath<TInput> & string>(
    path: P,
    next: FieldPathValue<TInput, P> | ((prev: FieldPathValue<TInput, P>) => FieldPathValue<TInput, P>),
  ) => void;
  readonly setValues: (next: TInput | ((prev: TInput) => TInput)) => void;
  readonly setError: (path: string, message: string | string[] | undefined) => void;
  readonly setWarning: (path: string, message: string | string[] | undefined) => void;
  readonly clearErrors: (path?: string) => void;
  readonly clearWarnings: (path?: string) => void;
  readonly setTouched: (path: string, touched?: boolean) => void;
  readonly setShowValidState: (show: boolean) => void;

  readonly validate: (trigger?: ValidationTrigger) => Promise<boolean>;
  readonly validateField: (path: string, trigger?: ValidationTrigger) => Promise<boolean>;
  readonly submit: (event?: Event) => Promise<TOutput | undefined>;
  readonly handleSubmit: (
    onValid?: (values: TOutput, form: FormInstance<TInput, TOutput>) => void | Promise<void>,
    onInvalid?: (errors: Readonly<Record<string, string[]>>, form: FormInstance<TInput, TOutput>) => void,
  ) => (event?: SubmitEvent) => Promise<TOutput | undefined>;
  readonly reset: (nextInitialValues?: TInput) => void;
  readonly focusFirstError: () => boolean;
  readonly formProps: () => FormElementProps;
  readonly destroy: () => void;
}

export type FormControlValidationBind = Pick<SeidrElementProps<"div">, "ariaInvalid" | "dataInvalid" | "dataValid">;
