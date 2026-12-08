import { isNullish, isNum } from "@fimbul-works/hvat";
import { isServer } from "@fimbul-works/seidr";
import { buildFormErrors, pathKey } from "../internal/index.js";
import type { FieldHandle, FormPath, InternalFieldStore, InternalFormStore, PendingFieldError } from "../types.js";

/**
 * Remaps registered descendant field stores, handles, pending errors, and DOM `name` attributes
 * whenever an array mutates item indices.
 *
 * @param {InternalFormStore<Record<string, unknown>, unknown>} store - Form store
 * @param {FormPath} arrayPath - Tuple path to the mutated array
 * @param {(oldIndex: number) => number | null} mapIndex - Old-to-new index mapper (`null` removes)
 */
export const shiftDescendantFields = (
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

  for (const [k, fieldStore] of Array.from(store.fieldStores.entries())) {
    if (!matchesPrefix(fieldStore.path)) {
      continue;
    }
    const handle = store.handles.get(k);
    store.fieldStores.delete(k);
    store.handles.delete(k);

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
    if (!server) {
      for (const el of fieldStore.elements) {
        el.setAttribute("name", nextKey);
      }
    }
  }

  let errorsChanged = false;
  const movedErrors: Array<[string, PendingFieldError]> = [];
  for (const [k, entry] of Array.from(store.pendingErrors.entries())) {
    if (!matchesPrefix(entry.path)) {
      continue;
    }
    store.pendingErrors.delete(k);
    errorsChanged = true;

    const nextIdx = mapIndex(entry.path[prefixLen] as number);
    if (!isNullish(nextIdx)) {
      const nextPath = [...arrayPath, nextIdx, ...entry.path.slice(prefixLen + 1)];
      const nextKey = pathKey(nextPath);
      movedErrors.push([nextKey, { path: nextPath, errors: entry.errors }]);
    }
  }

  for (const [nextKey, entry] of movedErrors) {
    store.pendingErrors.set(nextKey, entry);
  }

  if (errorsChanged) {
    const cur = store.state();
    store.state({ ...cur, errors: buildFormErrors(store.rootErrors, store.pendingErrors) });
  }
};
