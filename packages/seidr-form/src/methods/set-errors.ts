import { INTERNAL } from "../constants.js";
import { buildFormErrors, errorsEqual, pathKey } from "../internal/index.js";
import type { FieldPath, FormInstance } from "../types.js";

/**
 * Programmatically sets or clears errors on a field path.
 *
 * @template {Record<string, unknown>} TInput
 * @template TOutput
 * @template {FieldPath<TInput>} const P
 * @param {FormInstance<TInput, TOutput>} form - Form instance
 * @param {P} path - Field path tuple
 * @param {string[]} errors - Error messages (`[]` to clear)
 */
export const setErrors = <TInput extends Record<string, unknown>, TOutput, const P extends FieldPath<TInput>>(
  form: FormInstance<TInput, TOutput>,
  path: P,
  errors: string[],
): void => {
  const store = form[INTERNAL];
  const key = pathKey(path);
  const copy = [...errors];
  const prevErrors = store.pendingErrors.get(key)?.errors ?? [];
  const changed = !errorsEqual(prevErrors, copy);

  if (copy.length > 0) {
    store.pendingErrors.set(key, { path, errors: copy });
  } else {
    store.pendingErrors.delete(key);
  }

  const fieldStore = store.fieldStores.get(key);
  if (fieldStore) {
    const cur = fieldStore.state();
    if (!errorsEqual(cur.errors, copy)) {
      fieldStore.state({ ...cur, errors: copy });
    }
  }

  if (changed) {
    const latest = store.state();
    store.state({ ...latest, errors: buildFormErrors(store.rootErrors, store.pendingErrors) });
  }
};
