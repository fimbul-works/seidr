import { isUndef } from "@fimbul-works/hvat";
import { INTERNAL } from "./constants.js";
import {
  createFieldElementRef,
  createScopedValue,
  getAtPath,
  getElementInput,
  pathKey,
  setAtPath,
} from "./internal/index.js";
import type {
  FieldHandle,
  FieldOptions,
  FieldPath,
  FieldPathValue,
  FieldProps,
  FieldState,
  FormInstance,
  InternalFieldStore,
  InternalFormStore,
} from "./types.js";
import { validateIfRequired } from "./validate/index.js";

/**
 * Registers or retrieves a reactive field handle at tuple `path`, exposing a single
 * `Value<FieldState<T>>` and unified `FieldProps` (`name`, `autofocus`, `ref`, `onfocus`, `onblur`, `oninput`, `onchange`).
 *
 * @template {Record<string, unknown>} TInput
 * @template TOutput
 * @template {FieldPath<TInput>} const P
 * @param {FormInstance<TInput, TOutput>} form - Parent form instance
 * @param {P} path - Field path tuple (e.g. `["email"]` or `["items", 0, "title"]`)
 * @param {FieldOptions<FieldPathValue<TInput, P>>} [options] - Optional per-field overrides
 * @returns {FieldHandle<FieldPathValue<TInput, P>, P>} Field handle
 */
export const createField = <TInput extends Record<string, unknown>, TOutput, const P extends FieldPath<TInput>>(
  form: FormInstance<TInput, TOutput>,
  path: P,
  options?: FieldOptions<FieldPathValue<TInput, P>>,
): FieldHandle<FieldPathValue<TInput, P>, P> => {
  type TVal = FieldPathValue<TInput, P>;
  const store = form[INTERNAL] as InternalFormStore<TInput, TOutput>;
  const key = pathKey(path);

  const existingHandle = store.handles.get(key);
  if (existingHandle) {
    if (options) {
      const existingStore = existingHandle[INTERNAL];
      if (!isUndef(options.schema)) existingStore.schema = options.schema;
      if (!isUndef(options.validateOn)) existingStore.validateOn = options.validateOn;
      if (!isUndef(options.revalidateOn)) existingStore.revalidateOn = options.revalidateOn;
    }
    return existingHandle as FieldHandle<TVal, P>;
  }

  let init = getAtPath(store.values, path) as TVal;
  if (isUndef(init) && options && !isUndef(options.defaultValue)) {
    init = options.defaultValue;
    store.initialValues = setAtPath(store.initialValues as Record<string, unknown>, path, init) as Partial<TInput>;
    store.values = setAtPath(store.values, path, init);
  }

  const initialBaseline = (getAtPath(store.initialValues, path) as TVal) ?? init;
  const pendingErrors = store.pendingErrors.get(key)?.errors ?? [];

  const state = createScopedValue<FieldState<TVal>>(store, {
    value: init,
    initialValue: initialBaseline,
    isTouched: false,
    errors: pendingErrors,
  });

  const fieldStore: InternalFieldStore<TVal> = {
    form: form as FormInstance<Record<string, unknown>, unknown>,
    path,
    key,
    schema: options?.schema,
    validateOn: options?.validateOn,
    revalidateOn: options?.revalidateOn,
    state,
    initialElements: [],
    elements: [],
    validationId: 0,
  };

  store.fieldStores.set(key, fieldStore as InternalFieldStore<unknown>);

  const applyDomValue = (target: HTMLElement | null, trigger: "input" | "change"): void => {
    if (!target) {
      return;
    }
    const cur = fieldStore.state();
    const nextVal = getElementInput(target, cur.value) as TVal;
    const isDiscrete =
      (target as HTMLInputElement).type === "checkbox" ||
      (target as HTMLInputElement).type === "radio" ||
      target.tagName === "SELECT";

    if (!Object.is(cur.value, nextVal) || !cur.isTouched) {
      fieldStore.state({ ...cur, value: nextVal, isTouched: true });
      store.values = setAtPath(store.values, fieldStore.path, nextVal);
    }
    validateIfRequired(form, fieldStore as InternalFieldStore<unknown>, trigger, isDiscrete);
  };

  const props: FieldProps = {
    get name() {
      return fieldStore.key;
    },
    autofocus: pendingErrors.length > 0,
    get ref() {
      return createFieldElementRef(fieldStore as InternalFieldStore<unknown>);
    },
    onfocus: () => {
      const cur = fieldStore.state();
      if (!cur.isTouched) {
        fieldStore.state({ ...cur, isTouched: true });
      }
      validateIfRequired(form, fieldStore as InternalFieldStore<unknown>, "focus");
    },
    onblur: () => {
      const cur = fieldStore.state();
      if (!cur.isTouched) {
        fieldStore.state({ ...cur, isTouched: true });
      }
      validateIfRequired(form, fieldStore as InternalFieldStore<unknown>, "blur");
    },
    oninput: (e) => applyDomValue((e.currentTarget ?? e.target) as HTMLElement | null, "input"),
    onchange: (e) => applyDomValue((e.currentTarget ?? e.target) as HTMLElement | null, "change"),
  };

  const handle: FieldHandle<TVal, P> = {
    [INTERNAL]: fieldStore,
    get path() {
      return fieldStore.path as P;
    },
    state: state.as((s) => s),
    props,
  };

  store.handles.set(key, handle as unknown as FieldHandle<unknown>);
  return handle;
};
