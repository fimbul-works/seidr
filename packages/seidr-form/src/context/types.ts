import type { DerivedValue, Value } from "@fimbul-works/seidr";
import type { ArrayTracker } from "../array/types.js";
import type { FieldInternalRecord } from "../field/types.js";
import type { CreateFormOptions } from "../types.js";

/** Internal mutable state container shared across all form subsystems. */
export interface FormContext<TInput extends Record<string, unknown>, TOutput = TInput> {
  readonly options: CreateFormOptions<TInput, TOutput>;
  readonly server: boolean;
  readonly createInternalValue: <V>(init: V) => Value<V>;

  readonly initialValuesState: Value<TInput>;
  readonly valuesState: Value<TInput>;
  readonly errorsMapState: Value<Record<string, string[]>>;
  readonly warningsMapState: Value<Record<string, string[]>>;
  readonly rootErrorState: Value<string | undefined>;
  readonly touchedMapState: Value<Record<string, boolean>>;
  readonly validatedMapState: Value<Record<string, boolean>>;
  readonly validatingMapState: Value<Record<string, boolean>>;
  readonly formValidatingCountState: Value<number>;
  readonly isSubmittingState: Value<boolean>;
  readonly submitCountState: Value<number>;
  readonly showValidStateState: Value<boolean>;

  // Separated buckets prevent form schemas, field validators, and manual errors from clobbering each other.
  readonly formErrors: Map<string, string[]>;
  readonly fieldErrors: Map<string, string[]>;
  readonly manualErrors: Map<string, string[]>;

  readonly formWarnings: Map<string, string[]>;
  readonly fieldWarnings: Map<string, string[]>;
  readonly manualWarnings: Map<string, string[]>;

  readonly fieldRecords: Map<string, FieldInternalRecord<unknown, TInput>>;
  readonly arrayTrackers: Map<string, ArrayTracker<unknown>>;
  readonly unmountCleanups: Set<() => void>;

  formValidationSeq: number;
  formAbortController: AbortController | null;
  lastValidatedOutput: TOutput | undefined;
  disposed: boolean;
}

/** Public read-only reactive observables exposed on `FormInstance`. */
export interface FormDerivedState<TInput extends Record<string, unknown>> {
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
}
