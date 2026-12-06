import { createValue, getComponentScope, isServer, type Value } from "@fimbul-works/seidr";
import type { ArrayTracker } from "../array/types.js";
import type { FieldInternalRecord } from "../field/types.js";
import type { CreateFormOptions } from "../types.js";
import { cloneValue } from "../utils/path.js";
import type { FormContext } from "./types.js";

let nextAnonymousFormId = 1;

/**
 * Initializes the internal reactive state, separated error/warning buckets, field registry,
 * and lifecycle tracking context for a `createForm` instance.
 *
 * Uses component-scoped `createValue` when called inside an active component factory (for
 * SSR lock-step hydration), or deterministic non-hydrated IDs when instantiated outside a component.
 *
 * @template {Record<string, unknown>} TInput - Form input values shape
 * @template [TOutput=TInput] - Validated/coerced output shape
 * @param {CreateFormOptions<TInput, TOutput>} options - Form configuration and validation handlers
 * @returns {FormContext<TInput, TOutput>} Initialized internal form context
 */
export const createFormContext = <TInput extends Record<string, unknown>, TOutput = TInput>(
  options: CreateFormOptions<TInput, TOutput>,
): FormContext<TInput, TOutput> => {
  const server = isServer();
  const hasComponentScope = Boolean(getComponentScope());
  const anonFormId = hasComponentScope ? 0 : nextAnonymousFormId++;
  let anonStateSeq = 0;

  const createInternalValue = <V>(init: V): Value<V> =>
    hasComponentScope
      ? createValue<V>(init)
      : createValue<V>(init, { id: `seidr-form-${anonFormId}-${++anonStateSeq}`, hydrate: false });

  return {
    options,
    server,
    createInternalValue,

    initialValuesState: createInternalValue<TInput>(cloneValue(options.initialValues)),
    valuesState: createInternalValue<TInput>(cloneValue(options.initialValues)),
    errorsMapState: createInternalValue<Record<string, string[]>>({}),
    warningsMapState: createInternalValue<Record<string, string[]>>({}),
    rootErrorState: createInternalValue<string | undefined>(undefined),
    touchedMapState: createInternalValue<Record<string, boolean>>({}),
    validatedMapState: createInternalValue<Record<string, boolean>>({}),
    validatingMapState: createInternalValue<Record<string, boolean>>({}),
    formValidatingCountState: createInternalValue<number>(0),
    isSubmittingState: createInternalValue<boolean>(false),
    submitCountState: createInternalValue<number>(0),
    showValidStateState: createInternalValue<boolean>(options.showValidState ?? true),

    formErrors: new Map<string, string[]>(),
    fieldErrors: new Map<string, string[]>(),
    manualErrors: new Map<string, string[]>(),

    formWarnings: new Map<string, string[]>(),
    fieldWarnings: new Map<string, string[]>(),
    manualWarnings: new Map<string, string[]>(),

    fieldRecords: new Map<string, FieldInternalRecord<unknown, TInput>>(),
    arrayTrackers: new Map<string, ArrayTracker<unknown>>(),
    unmountCleanups: new Set<() => void>(),

    formValidationSeq: 0,
    formAbortController: null,
    lastValidatedOutput: undefined,
    disposed: false,
  };
};
