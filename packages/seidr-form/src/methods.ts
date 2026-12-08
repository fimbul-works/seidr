import { isArr, isUndef } from "@fimbul-works/hvat";
import { createRef, isServer } from "@fimbul-works/seidr";
import { handleSubmit } from "./handle-submit.js";
import {
  collectFormValues,
  focusFieldStore,
  getAtPath,
  INTERNAL,
  pathKey,
  setAtPath,
  syncElementDom,
} from "./internal.js";
import type { FieldPath, FieldPathValue, FormElementProps, FormInstance } from "./types.js";
import { validateIfRequired } from "./validate.js";

/**
 * Returns spreadable `<form>` attributes (`noValidate`, `onsubmit`, `ref`) linking `submit(form)`.
 *
 * @template {Record<string, unknown>} TInput
 * @template [TOutput=TInput]
 * @param {FormInstance<TInput, TOutput>} form - Form instance
 * @param {(values: TOutput, event?: Event) => void | Promise<void>} onValid - Valid submission handler
 * @param {(form: FormInstance<TInput, TOutput>, event?: Event) => void} [onInvalid] - Invalid submission handler
 * @returns {FormElementProps} Native `<form>` element props
 */
export const formProps = <TInput extends Record<string, unknown>, TOutput = TInput>(
  form: FormInstance<TInput, TOutput>,
  onValid: (values: TOutput, event?: Event) => void | Promise<void>,
  onInvalid?: (form: FormInstance<TInput, TOutput>, event?: Event) => void,
): FormElementProps => {
  const store = form[INTERNAL];
  const ref = createRef<HTMLFormElement>();
  ref.watch((el) => {
    store.element = el;
  });

  return {
    noValidate: true,
    onsubmit: handleSubmit(form, onValid, onInvalid),
    ref,
  };
};

/**
 * Programmatically submits the `<form>` element bound via `formProps()`.
 *
 * @template {Record<string, unknown>} TInput
 * @template TOutput
 * @param {FormInstance<TInput, TOutput>} form - Form instance
 */
export const submit = <TInput extends Record<string, unknown>, TOutput>(form: FormInstance<TInput, TOutput>): void => {
  form[INTERNAL].element?.requestSubmit();
};

/**
 * Reads the current value at tuple `path`.
 *
 * @template {Record<string, unknown>} TInput
 * @template TOutput
 * @template {FieldPath<TInput>} const P
 * @param {FormInstance<TInput, TOutput>} form - Form instance
 * @param {P} path - Field path tuple
 * @returns {FieldPathValue<TInput, P>} Current value at `path`
 */
export const getValue = <TInput extends Record<string, unknown>, TOutput, const P extends FieldPath<TInput>>(
  form: FormInstance<TInput, TOutput>,
  path: P,
): FieldPathValue<TInput, P> => {
  const store = form[INTERNAL];
  const fieldStore = store.fieldStores.get(pathKey(path));
  return (fieldStore ? fieldStore.state().value : getAtPath(store.values, path)) as FieldPathValue<TInput, P>;
};

/**
 * Returns the full current form values object by combining base values and registered fields.
 *
 * @template {Record<string, unknown>} TInput
 * @template TOutput
 * @param {FormInstance<TInput, TOutput>} form - Form instance
 * @returns {TInput} Current form values
 */
export const getValues = <TInput extends Record<string, unknown>, TOutput>(
  form: FormInstance<TInput, TOutput>,
): TInput => collectFormValues(form[INTERNAL]);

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

  if (copy.length > 0) {
    store.pendingErrors.set(key, copy);
  } else {
    store.pendingErrors.delete(key);
  }

  const fieldStore = store.fieldStores.get(key);
  if (fieldStore) {
    const cur = fieldStore.state();
    fieldStore.state({ ...cur, errors: copy });
  }
};

/**
 * Programmatically sets or clears root form errors.
 *
 * @template {Record<string, unknown>} TInput
 * @template TOutput
 * @param {FormInstance<TInput, TOutput>} form - Form instance
 * @param {string[]} errors - Root error messages (`[]` to clear)
 */
export const setFormErrors = <TInput extends Record<string, unknown>, TOutput>(
  form: FormInstance<TInput, TOutput>,
  errors: string[],
): void => {
  const store = form[INTERNAL];
  const cur = store.state();
  store.state({ ...cur, errors: [...errors] });
};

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

/**
 * Focuses the DOM element associated with the field at `path`.
 *
 * @template {Record<string, unknown>} TInput
 * @template TOutput
 * @template {FieldPath<TInput>} const P
 * @param {FormInstance<TInput, TOutput>} form - Form instance
 * @param {P} path - Field path tuple
 * @returns {boolean} True when an element received focus
 */
export const focus = <TInput extends Record<string, unknown>, TOutput, const P extends FieldPath<TInput>>(
  form: FormInstance<TInput, TOutput>,
  path: P,
): boolean => {
  const fieldStore = form[INTERNAL].fieldStores.get(pathKey(path));
  return fieldStore ? focusFieldStore(fieldStore) : false;
};
