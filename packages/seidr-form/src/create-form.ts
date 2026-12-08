import { onUnmounted, useId } from "@fimbul-works/seidr";
import { createScopedValue, INTERNAL } from "./internal.js";
import type {
  CreateFormOptions,
  FieldHandle,
  FormInstance,
  FormState,
  InternalArrayStore,
  InternalFieldStore,
  InternalFormStore,
} from "./types.js";

/**
 * Creates a lightweight reactive form instance backed by a single Standard Schema v1 validator
 * and a single `Value<FormState>` observable.
 *
 * @template {Record<string, unknown>} TInput - Form input values shape
 * @template [TOutput=TInput] - Validated/coerced output shape
 * @param {CreateFormOptions<TInput, TOutput>} options - Form schema and options
 * @returns {FormInstance<TInput, TOutput>} Reactive form handle
 */
export const createForm = <TInput extends Record<string, unknown>, TOutput = TInput>(
  options: CreateFormOptions<TInput, TOutput>,
): FormInstance<TInput, TOutput> => {
  const initialValues = (options.initialValues ? { ...options.initialValues } : {}) as Partial<TInput>;

  const store: InternalFormStore<TInput, TOutput> = {
    id: useId("form"),
    seq: 0,
    schema: options.schema,
    initialValues,
    values: { ...initialValues },
    validateOn: options.validateOn ?? "submit",
    revalidateOn: options.revalidateOn ?? "input",
    focusOnError: options.focusOnError ?? true,
    validationId: 0,
    submissionId: 0,
    element: null,
    state: undefined as never,
    fieldStores: new Map<string, InternalFieldStore<unknown>>(),
    handles: new Map<string, FieldHandle<unknown>>(),
    arrayStores: new Map<string, InternalArrayStore>(),
    pendingErrors: new Map<string, string[]>(),
  };

  store.state = createScopedValue<FormState>(store, {
    isSubmitting: false,
    isSubmitted: false,
    isValidating: false,
    errors: [],
  });

  onUnmounted(() => {
    store.validationId += 1;
    store.submissionId += 1;
    store.element = null;
  });

  return {
    [INTERNAL]: store,
    state: store.state.as((s) => s),
    fields: store.handles,
  };
};
