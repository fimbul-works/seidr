import { isArr, isUndef } from "@fimbul-works/hvat";
import { isServer } from "@fimbul-works/seidr";
import { INTERNAL } from "../constants.js";
import { getAtPath, syncElementDom } from "../internal/index.js";
import type { FormInstance } from "../types.js";

/**
 * Resets all fields, array trackers, errors, and submission state back to `initialValues`
 * (or to `nextInitialValues` when provided).
 *
 * @template {Record<string, unknown>} TInput
 * @template TOutput
 * @param {FormInstance<TInput, TOutput>} form - Form instance
 * @param {Partial<TInput>} [nextInitialValues] - Optional replacement initial values
 */
export const reset = <TInput extends Record<string, unknown>, TOutput>(
  form: FormInstance<TInput, TOutput>,
  nextInitialValues?: Partial<TInput>,
): void => {
  const server = isServer();
  const store = form[INTERNAL];

  store.validationId += 1;
  store.submissionId += 1;
  if (!isUndef(nextInitialValues)) {
    store.initialValues = { ...nextInitialValues };
  }
  store.values = { ...store.initialValues };
  store.rootErrors = [];
  store.pendingErrors.clear();

  for (const fieldStore of store.fieldStores.values()) {
    fieldStore.validationId += 1;
    const initVal = getAtPath(store.initialValues, fieldStore.path);
    fieldStore.state({
      value: initVal,
      initialValue: initVal,
      isTouched: false,
      errors: [],
    });
    if (!server) {
      for (const el of fieldStore.elements) {
        syncElementDom(el, initVal);
      }
    }
  }

  for (const arrayStore of store.arrayStores.values()) {
    const raw = getAtPath(store.values, arrayStore.path);
    const len = isArr(raw) ? raw.length : 0;
    arrayStore.items(
      Array.from({ length: len }, (_, index) => ({
        key: `${arrayStore.key}:${arrayStore.nextId++}`,
        index,
      })),
    );
  }

  store.state({
    isSubmitting: false,
    isSubmitted: false,
    isValidating: false,
    errors: [],
  });
};
