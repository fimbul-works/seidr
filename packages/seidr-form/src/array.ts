import { isArr, isNullish, isNum, isUndef } from "@fimbul-works/hvat";
import { isServer } from "@fimbul-works/seidr";
import { createScopedValue, getAtPath, INTERNAL, pathKey, setAtPath } from "./internal.js";
import type {
  ArrayElement,
  ArrayPath,
  FieldArrayEntry,
  FieldArrayHandle,
  FieldHandle,
  FieldPathValue,
  FormInstance,
  FormPath,
  InternalArrayStore,
  InternalFieldStore,
  InternalFormStore,
} from "./types.js";
import { validate } from "./validate.js";

const ensureArrayStore = <TInput extends Record<string, unknown>, TOutput>(
  form: FormInstance<TInput, TOutput>,
  path: FormPath,
): InternalArrayStore => {
  const store = form[INTERNAL];
  const key = pathKey(path);
  let arrayStore = store.arrayStores.get(key);
  if (!arrayStore) {
    const raw = getAtPath(store.values, path);
    const len = isArr(raw) ? raw.length : 0;
    let nextId = 1;
    const entries: FieldArrayEntry[] = Array.from({ length: len }, (_, index) => ({
      key: `${key}:${nextId++}`,
      index,
    }));
    arrayStore = {
      path,
      key,
      items: createScopedValue(store, entries),
      nextId,
    };
    store.arrayStores.set(key, arrayStore);
  }
  return arrayStore;
};

/**
 * Registers or retrieves a tracked array field handle yielding stable key/index pairs
 * for Seidr `List` rendering.
 *
 * @template {Record<string, unknown>} TInput
 * @template TOutput
 * @template {ArrayPath<TInput>} const P
 * @param {FormInstance<TInput, TOutput>} form - Parent form instance
 * @param {P} path - Tuple path to an array field
 * @returns {FieldArrayHandle<P>} Array handle with reactive `items`
 */
export const createFieldArray = <TInput extends Record<string, unknown>, TOutput, const P extends ArrayPath<TInput>>(
  form: FormInstance<TInput, TOutput>,
  path: P,
): FieldArrayHandle<P> => {
  const arrayStore = ensureArrayStore(form, path);
  return {
    path,
    items: arrayStore.items.as((list) => list),
  };
};

const shiftDescendantFields = (
  store: InternalFormStore<Record<string, unknown>, unknown>,
  arrayPath: FormPath,
  mapIndex: (oldIndex: number) => number | null,
): void => {
  const prefixLen = arrayPath.length;
  const matchesPrefix = (candidate: FormPath): boolean => {
    if (candidate.length <= prefixLen || !isNum(candidate[prefixLen])) {
      return false;
    }
    for (let i = 0; i < prefixLen; i++) {
      if (candidate[i] !== arrayPath[i]) {
        return false;
      }
    }
    return true;
  };

  const movedStores: Array<[string, InternalFieldStore<unknown>, FieldHandle<unknown> | undefined]> = [];

  for (const [k, fieldStore] of store.fieldStores.entries()) {
    if (!matchesPrefix(fieldStore.path)) {
      continue;
    }
    const handle = store.handles.get(k);
    store.fieldStores.delete(k);
    store.handles.delete(k);
    store.pendingErrors.delete(k);

    const nextIdx = mapIndex(fieldStore.path[prefixLen] as number);
    if (!isNullish(nextIdx)) {
      const nextPath = [...arrayPath, nextIdx, ...fieldStore.path.slice(prefixLen + 1)];
      const nextKey = pathKey(nextPath);
      fieldStore.path = nextPath;
      fieldStore.key = nextKey;
      movedStores.push([nextKey, fieldStore, handle]);
    }
  }

  const server = isServer();
  for (const [nextKey, fieldStore, handle] of movedStores) {
    store.fieldStores.set(nextKey, fieldStore);
    if (handle) {
      store.handles.set(nextKey, handle);
    }
    const errs = fieldStore.state().errors;
    if (errs.length > 0) {
      store.pendingErrors.set(nextKey, errs);
    }
    if (!server) {
      for (const el of fieldStore.elements) {
        el.setAttribute("name", nextKey);
      }
    }
  }
};

const commitArrayChange = <TInput extends Record<string, unknown>, TOutput>(
  form: FormInstance<TInput, TOutput>,
  path: FormPath,
  nextValues: unknown[],
  nextEntries: Array<{ key: string }>,
  mapIndex: (oldIndex: number) => number | null,
): void => {
  const store = form[INTERNAL] as InternalFormStore<Record<string, unknown>, unknown>;
  const arrayStore = ensureArrayStore(form, path);
  store.values = setAtPath(store.values, path, nextValues);
  shiftDescendantFields(store, path, mapIndex);
  arrayStore.items(nextEntries.map((entry, index) => ({ key: entry.key, index })));

  const useReval = store.validateOn === "submit" ? store.state().isSubmitted : store.pendingErrors.size > 0;
  const activeMode = useReval ? store.revalidateOn : store.validateOn;
  if (activeMode === "input" || activeMode === "change") {
    validate(form);
  }
};

const readCurrentArray = <TInput extends Record<string, unknown>, TOutput, TItem>(
  form: FormInstance<TInput, TOutput>,
  path: FormPath,
): TItem[] => {
  const store = form[INTERNAL];
  const raw = getAtPath(store.values, path);
  const items = isArr(raw) ? [...raw] : [];
  for (const fieldStore of store.fieldStores.values()) {
    if (fieldStore.path.length > path.length && isNum(fieldStore.path[path.length])) {
      let samePrefix = true;
      for (let i = 0; i < path.length; i++) {
        if (fieldStore.path[i] !== path[i]) {
          samePrefix = false;
          break;
        }
      }
      if (samePrefix && fieldStore.path.length === path.length + 1) {
        items[fieldStore.path[path.length] as number] = fieldStore.state().value;
      } else if (samePrefix) {
        const subRoot = { arr: items };
        const updated = setAtPath(subRoot, ["arr", ...fieldStore.path.slice(path.length)], fieldStore.state().value);
        Object.assign(items, updated.arr);
      }
    }
  }
  return items as TItem[];
};

/**
 * Inserts an item at `at` (defaults to appending at the end).
 */
export const insert = <TInput extends Record<string, unknown>, TOutput, const P extends ArrayPath<TInput>>(
  form: FormInstance<TInput, TOutput>,
  path: P,
  item: ArrayElement<FieldPathValue<TInput, P>>,
  at?: number,
): void => {
  const arrayStore = ensureArrayStore(form, path);
  const current = readCurrentArray(form, path);
  const curEntries = arrayStore.items();
  const targetIdx = isUndef(at) ? current.length : Math.max(0, Math.min(at, current.length));

  const nextValues = [...current.slice(0, targetIdx), item, ...current.slice(targetIdx)];
  const nextEntries = [
    ...curEntries.slice(0, targetIdx),
    { key: `${arrayStore.key}:${arrayStore.nextId++}` },
    ...curEntries.slice(targetIdx),
  ];
  commitArrayChange(form, path, nextValues, nextEntries, (i) => (i >= targetIdx ? i + 1 : i));
};

/** Appends an item to the end of an array field. */
export const append = <TInput extends Record<string, unknown>, TOutput, const P extends ArrayPath<TInput>>(
  form: FormInstance<TInput, TOutput>,
  path: P,
  item: ArrayElement<FieldPathValue<TInput, P>>,
): void => insert(form, path, item);

/** Prepends an item to the beginning of an array field. */
export const prepend = <TInput extends Record<string, unknown>, TOutput, const P extends ArrayPath<TInput>>(
  form: FormInstance<TInput, TOutput>,
  path: P,
  item: ArrayElement<FieldPathValue<TInput, P>>,
): void => insert(form, path, item, 0);

/** Removes the item at `at` from an array field. */
export const remove = <TInput extends Record<string, unknown>, TOutput, const P extends ArrayPath<TInput>>(
  form: FormInstance<TInput, TOutput>,
  path: P,
  at: number,
): void => {
  const arrayStore = ensureArrayStore(form, path);
  const current = readCurrentArray(form, path);
  if (at < 0 || at >= current.length) {
    return;
  }
  const curEntries = arrayStore.items();
  commitArrayChange(
    form,
    path,
    current.filter((_, i) => i !== at),
    curEntries.filter((_, i) => i !== at),
    (i) => (i === at ? null : i > at ? i - 1 : i),
  );
};

/** Swaps two items in an array field by index. */
export const swap = <TInput extends Record<string, unknown>, TOutput, const P extends ArrayPath<TInput>>(
  form: FormInstance<TInput, TOutput>,
  path: P,
  at: number,
  and: number,
): void => {
  const arrayStore = ensureArrayStore(form, path);
  const current = readCurrentArray(form, path);
  if (at === and || at < 0 || and < 0 || at >= current.length || and >= current.length) {
    return;
  }
  const nextValues = [...current];
  const nextEntries = [...arrayStore.items()];
  [nextValues[at], nextValues[and]] = [nextValues[and], nextValues[at]];
  [nextEntries[at], nextEntries[and]] = [nextEntries[and]!, nextEntries[at]!];
  commitArrayChange(form, path, nextValues, nextEntries, (i) => (i === at ? and : i === and ? at : i));
};

/** Moves an item from index `from` to index `to`. */
export const move = <TInput extends Record<string, unknown>, TOutput, const P extends ArrayPath<TInput>>(
  form: FormInstance<TInput, TOutput>,
  path: P,
  from: number,
  to: number,
): void => {
  const arrayStore = ensureArrayStore(form, path);
  const current = readCurrentArray(form, path);
  if (from === to || from < 0 || to < 0 || from >= current.length || to >= current.length) {
    return;
  }
  const nextValues = [...current];
  const nextEntries = [...arrayStore.items()];
  const [movedVal] = nextValues.splice(from, 1);
  const [movedEntry] = nextEntries.splice(from, 1);
  nextValues.splice(to, 0, movedVal);
  nextEntries.splice(to, 0, movedEntry!);
  commitArrayChange(form, path, nextValues, nextEntries, (i) => {
    if (i === from) return to;
    if (from < to) return i > from && i <= to ? i - 1 : i;
    return i >= to && i < from ? i + 1 : i;
  });
};

/** Replaces an entire array field with `nextItems`. */
export const replace = <TInput extends Record<string, unknown>, TOutput, const P extends ArrayPath<TInput>>(
  form: FormInstance<TInput, TOutput>,
  path: P,
  nextItems: Array<ArrayElement<FieldPathValue<TInput, P>>>,
): void => {
  const arrayStore = ensureArrayStore(form, path);
  const nextEntries = nextItems.map(() => ({ key: `${arrayStore.key}:${arrayStore.nextId++}` }));
  commitArrayChange(form, path, [...nextItems], nextEntries, () => null);
};
