import { isPromLike } from "@fimbul-works/hvat";
import { INTERNAL } from "../constants.js";
import { buildFormErrors, errorsEqual } from "../internal/index.js";
import type { StandardSchemaV1Result } from "../standard-schema/index.js";
import type { FormInstance, InternalFieldStore } from "../types.js";
import { validate } from "./validate.js";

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

    const prevErrors = store.pendingErrors.get(fieldStore.key)?.errors ?? [];
    const nextErrors = result.issues ? result.issues.map((i) => i.message) : [];
    const changed = !errorsEqual(prevErrors, nextErrors);

    if (nextErrors.length > 0) {
      store.pendingErrors.set(fieldStore.key, { path: fieldStore.path, errors: nextErrors });
    } else {
      store.pendingErrors.delete(fieldStore.key);
    }

    const curField = fieldStore.state();
    if (!errorsEqual(curField.errors, nextErrors)) {
      fieldStore.state({ ...curField, errors: nextErrors });
    }

    if (changed) {
      const latest = store.state();
      store.state({ ...latest, errors: buildFormErrors(store.rootErrors, store.pendingErrors) });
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
