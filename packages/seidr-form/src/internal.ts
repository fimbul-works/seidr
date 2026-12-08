import { isArr, isNum, isObj } from "@fimbul-works/hvat";
import { createRef, createValue, isServer, type Ref, type Value } from "@fimbul-works/seidr";
import type { FormPath, InternalFieldStore, InternalFormStore } from "./types.js";

/** Internal store property key. */
export const INTERNAL = "~internal" as const;

const UNSAFE_SEGMENTS = new Set(["__proto__", "constructor", "prototype"]);

/**
 * Joins tuple path segments into a canonical dot string (`"items.0.title"`).
 *
 * @param {FormPath} path - Tuple path
 * @returns {string} Dot-joined path key
 */
export const pathKey = (path: FormPath): string => path.join(".");

/**
 * Reads a nested property along `path`.
 *
 * @param {unknown} root - Root object or array
 * @param {FormPath} path - Segment tuple path
 * @returns {unknown} Nested value or `undefined`
 */
export const getAtPath = (root: unknown, path: FormPath): unknown => {
  let current = root;
  for (const seg of path) {
    if ((!isObj(current) && !isArr(current)) || UNSAFE_SEGMENTS.has(String(seg))) {
      return undefined;
    }
    current = (current as Record<PropertyKey, unknown>)[seg];
  }
  return current;
};

/**
 * Returns a shallow-cloned tree along `path` with `value` set at the leaf.
 *
 * @param {Record<string, unknown>} root - Root form values object
 * @param {FormPath} path - Target tuple path
 * @param {unknown} value - New value at leaf
 * @returns {Record<string, unknown>} Updated root values object
 */
export const setAtPath = (root: Record<string, unknown>, path: FormPath, value: unknown): Record<string, unknown> => {
  if (path.length === 0) {
    return (isObj(value) ? { ...(value as Record<string, unknown>) } : root) as Record<string, unknown>;
  }

  for (const seg of path) {
    if (UNSAFE_SEGMENTS.has(String(seg))) {
      return root;
    }
  }

  const writeAt = (node: unknown, idx: number): unknown => {
    const seg = path[idx]!;
    const nextVal =
      idx === path.length - 1
        ? value
        : writeAt(isObj(node) || isArr(node) ? (node as Record<PropertyKey, unknown>)[seg] : undefined, idx + 1);
    if (isNum(seg) || isArr(node)) {
      const nextArr = isArr(node) ? [...node] : [];
      (nextArr as unknown[])[Number(seg)] = nextVal;
      return nextArr;
    }
    const nextObj = isObj(node) ? { ...(node as Record<string, unknown>) } : {};
    nextObj[seg] = nextVal;
    return nextObj;
  };

  return writeAt(root, 0) as Record<string, unknown>;
};

/**
 * Creates a component-scoped `Value`, or an explicit unhydrated `Value` when instantiated outside a component.
 *
 * @template T
 * @param {InternalFormStore<Record<string, unknown>, unknown>} store - Form store
 * @param {T} init - Initial value
 * @returns {Value<T>} Created observable value
 */
export const createScopedValue = <T>(store: InternalFormStore<Record<string, unknown>, unknown>, init: T): Value<T> =>
  createValue<T>(init, { id: `${store.id}-${++store.seq}`, hydrate: false });

/**
 * Reads the current user value from a native DOM form control.
 *
 * @param {HTMLElement} el - Input, textarea, or select element
 * @param {unknown} current - Previous value (used when an unchecked radio receives an event)
 * @returns {unknown} Extracted element input value
 */
export const getElementInput = (el: HTMLElement, current: unknown): unknown => {
  const input = el as HTMLInputElement;
  if (input.type === "checkbox") {
    return input.checked;
  }
  if (input.type === "radio") {
    return input.checked ? input.value : current;
  }
  if (input.type === "file") {
    const files = input.files;
    if (!files) {
      return input.multiple ? [] : undefined;
    }
    return input.multiple ? Array.from(files) : files[0];
  }
  if (el.tagName === "SELECT") {
    const select = el as HTMLSelectElement;
    if (select.multiple) {
      return Array.from(select.options)
        .filter((opt) => opt.selected && !opt.disabled)
        .map((opt) => opt.value);
    }
  }
  return input.value;
};

/**
 * Synchronizes a mounted native DOM control element with programmatic `setValue` / `reset` updates.
 *
 * @param {HTMLElement} el - Target form control element
 * @param {unknown} value - New field value
 */
export const syncElementDom = (el: HTMLElement, value: unknown): void => {
  const input = el as HTMLInputElement;
  if (input.type === "checkbox") {
    input.checked = Boolean(value);
    return;
  }
  if (input.type === "radio") {
    input.checked = value != null && input.value === String(value);
    return;
  }
  if (input.type === "file") {
    if (value == null || (isArr(value) && value.length === 0)) {
      input.value = "";
    }
    return;
  }
  if (el.tagName === "SELECT") {
    const select = el as HTMLSelectElement;
    if (select.multiple && isArr(value)) {
      const selected = new Set(value.map(String));
      for (const opt of select.options) {
        opt.selected = selected.has(opt.value);
      }
      return;
    }
    const str = value == null ? "" : String(value);
    if (select.value !== str) {
      select.value = str;
    }
    queueMicrotask(() => {
      if (select.value !== str) {
        select.value = str;
      }
    });
    return;
  }
  if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") {
    const str = value == null ? "" : String(value);
    if (input.value !== str) {
      input.value = str;
    }
  }
};

/**
 * Focuses `el` itself or its first focusable descendant (for composite Seidr UI roots).
 *
 * @param {HTMLElement | null | undefined} el - Field element or composite root
 * @returns {boolean} True when an element received focus
 */
export const focusElement = (el: HTMLElement | null | undefined): boolean => {
  if (!el) {
    return false;
  }
  el.focus();
  if ((el.getRootNode() as Document | ShadowRoot).activeElement === el) {
    return true;
  }
  const inner = el.querySelector<HTMLElement>(
    'input:not([disabled]):not([type="hidden"]),textarea:not([disabled]),select:not([disabled]),button:not([disabled]),[tabindex]:not([tabindex="-1"]):not([disabled])',
  );
  if (!inner) {
    return false;
  }
  inner.focus();
  return (inner.getRootNode() as Document | ShadowRoot).activeElement === inner;
};

/**
 * Focuses the first mounted element attached to `fieldStore`.
 *
 * @param {InternalFieldStore<unknown>} fieldStore - Target field store
 * @returns {boolean} True when an element received focus
 */
export const focusFieldStore = (fieldStore: InternalFieldStore<unknown>): boolean => {
  for (const el of fieldStore.elements) {
    if (focusElement(el)) {
      return true;
    }
  }
  return false;
};

/**
 * Creates a fresh `Ref<E>` registering/unregistering a DOM node on `fieldStore.elements`
 * and syncing native element values upon client mount.
 *
 * @template {HTMLElement} [E=HTMLElement]
 * @param {InternalFieldStore<unknown>} fieldStore - Target field store
 * @returns {Ref<E>} Element ref bound to `fieldStore`
 */
export const createFieldElementRef = <E extends HTMLElement = HTMLElement>(
  fieldStore: InternalFieldStore<unknown>,
): Ref<E> => {
  const server = isServer();
  const ref = createRef<E>();
  let current: E | null = null;

  ref.watch((raw) => {
    const el = raw as E | null;
    if (current && current !== el) {
      fieldStore.elements = fieldStore.elements.filter((item) => item !== current);
    }
    current = el;
    if (el) {
      if (!fieldStore.elements.includes(el)) {
        fieldStore.elements.push(el);
      }
      if (!server) {
        syncElementDom(el, fieldStore.state().value);
      }
    }
  });

  return ref;
};

/**
 * Builds an up-to-date form values snapshot from base values + all registered fields.
 *
 * @template {Record<string, unknown>} TInput
 * @param {InternalFormStore<TInput, unknown>} store - Form store
 * @returns {TInput} Snapshot ready for Standard Schema validation
 */
export const collectFormValues = <TInput extends Record<string, unknown>>(
  store: InternalFormStore<TInput, unknown>,
): TInput => {
  let snapshot: Record<string, unknown> = { ...store.values };
  for (const fieldStore of store.fieldStores.values()) {
    snapshot = setAtPath(snapshot, fieldStore.path, fieldStore.state().value);
  }
  return snapshot as TInput;
};

/**
 * Checks whether two string error arrays are shallowly equal.
 *
 * @param {readonly string[]} a - First list
 * @param {readonly string[]} b - Second list
 * @returns {boolean} True when lengths and elements match
 */
export const errorsEqual = (a: readonly string[], b: readonly string[]): boolean =>
  a.length === b.length && a.every((msg, idx) => msg === b[idx]);
