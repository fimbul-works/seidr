import { isPromLike } from "@fimbul-works/hvat";
import { collectFormValues, errorsEqual, focusFieldStore, INTERNAL } from "./internal.js";
import { issuePathToKey, type StandardSchemaV1Result } from "./standard-schema.js";
import type { FieldValidationTrigger, FormInstance, InternalFieldStore, InternalFormStore } from "./types.js";

/**
 * Validates the full form schema (sync or async) using a monotonic `validationId`
 * so superseded async validations never overwrite newer state. Sync validators commit
 * synchronously without toggling `isValidating`.
 *
 * @template {Record<string, unknown>} TInput
 * @template [TOutput=TInput]
 * @param {FormInstance<TInput, TOutput>} form - Form instance
 * @param {{ shouldFocus?: boolean }} [options] - Validation options
 * @returns {Promise<StandardSchemaV1Result<TOutput>>} Standard Schema result
 */
export const validate = <TInput extends Record<string, unknown>, TOutput = TInput>(
  form: FormInstance<TInput, TOutput>,
  options?: { shouldFocus?: boolean },
): Promise<StandardSchemaV1Result<TOutput>> => {
  const store = form[INTERNAL] as InternalFormStore<TInput, TOutput>;
  const validationId = ++store.validationId;

  const commit = (result: StandardSchemaV1Result<TOutput>): StandardSchemaV1Result<TOutput> => {
    if (store.validationId !== validationId) {
      return result;
    }

    const rootErrors: string[] = [];
    const errorsByKey = new Map<string, string[]>();

    if (result.issues) {
      for (const issue of result.issues) {
        const key = issuePathToKey(issue.path);
        if (!key) {
          rootErrors.push(issue.message);
        } else {
          const list = errorsByKey.get(key);
          if (list) {
            list.push(issue.message);
          } else {
            errorsByKey.set(key, [issue.message]);
          }
        }
      }
    }

    store.pendingErrors = errorsByKey;
    let shouldFocus = Boolean(options?.shouldFocus);

    for (const fieldStore of store.fieldStores.values()) {
      const nextErrors = errorsByKey.get(fieldStore.key) ?? [];
      const curField = fieldStore.state();
      if (!errorsEqual(curField.errors, nextErrors)) {
        fieldStore.state({ ...curField, errors: nextErrors });
      }
      if (shouldFocus && nextErrors.length > 0 && focusFieldStore(fieldStore)) {
        shouldFocus = false;
      }
    }

    const latest = store.state();
    store.state({
      ...latest,
      isValidating: false,
      errors: rootErrors,
    });

    return result;
  };

  const raw = store.schema["~standard"].validate(collectFormValues(store));
  if (!isPromLike<StandardSchemaV1Result<TOutput>>(raw)) {
    return Promise.resolve(commit(raw));
  }

  const prevState = store.state();
  if (!prevState.isValidating) {
    store.state({ ...prevState, isValidating: true });
  }

  return Promise.resolve(raw).then(commit, (error) => {
    if (store.validationId === validationId) {
      const latest = store.state();
      if (latest.isValidating) {
        store.state({ ...latest, isValidating: false });
      }
    }
    throw error;
  });
};

/**
 * Validates either an isolated field schema (if configured on `fieldStore`) or the full form schema.
 *
 * @template {Record<string, unknown>} TInput
 * @template TOutput
 * @param {FormInstance<TInput, TOutput>} form - Form instance
 * @param {InternalFieldStore<unknown>} fieldStore - Target field store
 */
export const validateFieldStore = <TInput extends Record<string, unknown>, TOutput>(
  form: FormInstance<TInput, TOutput>,
  fieldStore: InternalFieldStore<unknown>,
): Promise<void> => {
  if (!fieldStore.schema) {
    return validate(form).then(() => {});
  }

  const store = form[INTERNAL];
  const validationId = ++fieldStore.validationId;

  const commit = (result: StandardSchemaV1Result<unknown>): void => {
    if (fieldStore.validationId !== validationId) {
      return;
    }

    const nextErrors = result.issues ? result.issues.map((i) => i.message) : [];
    if (nextErrors.length > 0) {
      store.pendingErrors.set(fieldStore.key, nextErrors);
    } else {
      store.pendingErrors.delete(fieldStore.key);
    }

    const curField = fieldStore.state();
    if (!errorsEqual(curField.errors, nextErrors)) {
      fieldStore.state({ ...curField, errors: nextErrors });
    }
  };

  const raw = fieldStore.schema["~standard"].validate(fieldStore.state().value);
  if (!isPromLike<StandardSchemaV1Result<unknown>>(raw)) {
    commit(raw);
    return Promise.resolve();
  }

  const prevForm = store.state();
  if (!prevForm.isValidating) {
    store.state({ ...prevForm, isValidating: true });
  }

  return Promise.resolve(raw)
    .then(commit)
    .finally(() => {
      const latest = store.state();
      if (latest.isValidating) {
        store.state({ ...latest, isValidating: false });
      }
    });
};

/**
 * Triggers validation when `trigger` matches the active validation or revalidation mode.
 *
 * @template {Record<string, unknown>} TInput
 * @template TOutput
 * @param {FormInstance<TInput, TOutput>} form - Form instance
 * @param {InternalFieldStore<unknown>} fieldStore - Target field store
 * @param {FieldValidationTrigger} trigger - Event trigger
 * @param {boolean} [isDiscreteControl=false] - Whether change came from checkbox/radio/select control
 */
export const validateIfRequired = <TInput extends Record<string, unknown>, TOutput>(
  form: FormInstance<TInput, TOutput>,
  fieldStore: InternalFieldStore<unknown>,
  trigger: FieldValidationTrigger,
  isDiscreteControl = false,
): void => {
  const store = form[INTERNAL];
  const initialMode = fieldStore.validateOn ?? store.validateOn;
  const revalMode = fieldStore.revalidateOn ?? store.revalidateOn;
  const useReval = initialMode === "submit" ? store.state().isSubmitted : fieldStore.state().errors.length > 0;
  const activeMode = useReval ? revalMode : initialMode;

  if (activeMode === trigger || (isDiscreteControl && trigger === "change" && activeMode === "input")) {
    validateFieldStore(form, fieldStore);
  }
};
