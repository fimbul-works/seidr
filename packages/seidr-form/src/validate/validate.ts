import { isPromLike } from "@fimbul-works/hvat";
import { INTERNAL } from "../constants.js";
import { buildFormErrors, collectFormValues, errorsEqual, focusFieldStore, pathKey } from "../internal/index.js";
import { issuePathToFormPath, type StandardSchemaV1Result } from "../standard-schema/index.js";
import type { FormInstance, InternalFormStore, PendingFieldError } from "../types.js";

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
    const errorsByKey = new Map<string, PendingFieldError>();

    if (result.issues) {
      for (const issue of result.issues) {
        const formPath = issuePathToFormPath(issue.path);
        const key = formPath ? pathKey(formPath) : "";
        if (!key || !formPath) {
          rootErrors.push(issue.message);
        } else {
          const entry = errorsByKey.get(key);
          if (entry) {
            entry.errors.push(issue.message);
          } else {
            errorsByKey.set(key, { path: formPath, errors: [issue.message] });
          }
        }
      }
    }

    store.rootErrors = rootErrors;
    store.pendingErrors = errorsByKey;
    let shouldFocus = Boolean(options?.shouldFocus);

    for (const fieldStore of store.fieldStores.values()) {
      const nextErrors = errorsByKey.get(fieldStore.key)?.errors ?? [];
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
      errors: buildFormErrors(rootErrors, errorsByKey),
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
