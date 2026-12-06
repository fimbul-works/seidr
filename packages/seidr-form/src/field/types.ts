import type { DerivedValue, ReactiveValue, Ref, SeidrElementTagNameMap, Value } from "@fimbul-works/seidr";
import type { FormContext } from "../context/types.js";
import type {
  FieldHandle,
  FieldOptions,
  GenericBindProps,
  NativeCheckboxProps,
  NativeInputProps,
  NativeRadioProps,
  NativeSelectProps,
  NativeTextAreaProps,
  ValidationState,
  ValidationTrigger,
} from "../types.js";
import type { DebouncedFunction } from "../utils/debounce.js";

/** Internal bookkeeping record for a registered form field path. */
export interface FieldInternalRecord<
  TValue = unknown,
  TValues extends Record<string, unknown> = Record<string, unknown>,
> {
  path: string;
  options: FieldOptions<TValue, TValues>;
  showValidOverride: Value<boolean | undefined>;
  ref: Ref<HTMLElement>;
  elements: Set<HTMLElement>;
  seq: number;
  abortController: AbortController | null;
  debouncedRun: DebouncedFunction<[ValidationTrigger]> | null;
  debouncedWarnRun: DebouncedFunction<[]> | null;
  debouncedMs: number;
  handle: FieldHandle<TValue, TValues> | null;
}

/** Parameters required to construct native and custom DOM prop builders for a field handle. */
export interface FieldControlPropsParams<TVal, TInput extends Record<string, unknown>, TOutput> {
  ctx: FormContext<TInput, TOutput>;
  nameProp: ReactiveValue<string>;
  getPath: () => string;
  getRecord: () => FieldInternalRecord<unknown, TInput>;
  value: DerivedValue<TVal>;
  stringValue: DerivedValue<string>;
  fieldError: DerivedValue<string | undefined>;
  validationState: DerivedValue<ValidationState | undefined>;
  ariaInvalid: DerivedValue<"true" | undefined>;
  dataInvalid: DerivedValue<"" | undefined>;
  dataValid: DerivedValue<"" | undefined>;
  handleBlur: () => void;
}

/** Collection of native DOM and generic binding prop factories for a field handle. */
export interface FieldControlPropsBuilders<TVal> {
  inputProps: () => NativeInputProps;
  textareaProps: () => NativeTextAreaProps;
  selectProps: () => NativeSelectProps;
  checkboxProps: () => NativeCheckboxProps;
  radioProps: (radioValue: string) => NativeRadioProps;
  bindProps: <K extends keyof SeidrElementTagNameMap = keyof SeidrElementTagNameMap>() => GenericBindProps<TVal, K>;
}
