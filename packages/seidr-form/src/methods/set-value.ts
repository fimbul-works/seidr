import { isServer } from "@fimbul-works/seidr";
import { INTERNAL } from "../constants.js";
import { pathKey, setAtPath, syncElementDom } from "../internal/index.js";
import type { FieldPath, FieldPathValue, FormInstance } from "../types.js";
import { validateIfRequired } from "../validate/index.js";

/**
 * Programmatically sets a field value at `path`, updates DOM controls, and revalidates if configured.
 *
 * @template {Record<string, unknown>} TInput
 * @template TOutput
 * @template {FieldPath<TInput>} const P
 * @param {FormInstance<TInput, TOutput>} form - Form instance
 * @param {P} path - Field path tuple
 * @param {FieldPathValue<TInput, P>} value - New field value
 * @param {{ shouldTouch?: boolean; shouldValidate?: boolean }} [options] - Optional behavior overrides
 */
export const setValue = <TInput extends Record<string, unknown>, TOutput, const P extends FieldPath<TInput>>(
  form: FormInstance<TInput, TOutput>,
  path: P,
  value: FieldPathValue<TInput, P>,
  options?: { shouldTouch?: boolean; shouldValidate?: boolean },
): void => {
  const server = isServer();
  const store = form[INTERNAL];
  const key = pathKey(path);
  store.values = setAtPath(store.values, path, value);

  const fieldStore = store.fieldStores.get(key);
  if (!fieldStore) {
    return;
  }

  const cur = fieldStore.state();
  const nextTouched = options?.shouldTouch ?? true;
  if (!Object.is(cur.value, value) || cur.isTouched !== nextTouched) {
    fieldStore.state({ ...cur, value, isTouched: nextTouched });
  }
  if (!server) {
    for (const el of fieldStore.elements) {
      syncElementDom(el, value);
    }
  }
  if (options?.shouldValidate !== false) {
    validateIfRequired(form, fieldStore, "input", true);
  }
};
