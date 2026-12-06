import { isArr, isNullish, isObj } from "@fimbul-works/hvat";

const UNSAFE_SEGMENTS = new Set(["__proto__", "constructor", "prototype"]);
const INDEX_PATTERN = /^(0|[1-9]\d*)$/;

const isUnsafeSegment = (segment: string): boolean => UNSAFE_SEGMENTS.has(segment);
const isArrayIndex = (segment: string): boolean => INDEX_PATTERN.test(segment);

/**
 * Normalizes bracket and quoted path notation (e.g. `items[0].name`) into dot notation (`items.0.name`).
 *
 * @param {string} path - Raw field path
 * @returns {string} Canonical dot-separated path
 */
export const normalizePath = (path: string): string => {
  if (!path) {
    return "";
  }
  return path
    .replace(/\[['"]?([^[\]'"]+)['"]?\]/g, ".$1")
    .replace(/^\.+|\.+$/g, "")
    .replace(/\.{2,}/g, ".");
};

/**
 * Splits a normalized field path into its object/array key segments.
 *
 * @param {string} path - Dot or bracket field path
 * @returns {string[]} Ordered path segments
 */
export const splitPath = (path: string): string[] => {
  const normalized = normalizePath(path);
  if (!normalized) {
    return [];
  }
  return normalized.split(".").filter(Boolean);
};

/**
 * Reads a nested value from `obj` using a dot/bracket path.
 *
 * @param {unknown} obj - Root object or array
 * @param {string} path - Path to read (`""` returns `obj`)
 * @returns {unknown} Value at `path`, or `undefined` if unreachable
 */
export const getByPath = (obj: unknown, path: string): unknown => {
  const segments = splitPath(path);
  let current: unknown = obj;

  for (const segment of segments) {
    if (isNullish(current) || isUnsafeSegment(segment)) {
      return undefined;
    }
    if (isArr(current)) {
      if (!isArrayIndex(segment)) {
        return undefined;
      }
      current = current[Number(segment)];
      continue;
    }
    if (isObj(current)) {
      current = (current as Record<string, unknown>)[segment];
      continue;
    }
    return undefined;
  }

  return current;
};

/**
 * Returns a new shallow-cloned tree along `path` with `value` written at the leaf.
 *
 * @template T
 * @param {T} obj - Root object or array
 * @param {string} path - Target field path (`""` returns `value as T`)
 * @param {unknown} value - Value to assign at `path`
 * @returns {T} Updated root structure
 */
export const setByPath = <T>(obj: T, path: string, value: unknown): T => {
  const segments = splitPath(path);
  if (segments.length === 0) {
    return value as T;
  }

  for (const segment of segments) {
    if (isUnsafeSegment(segment)) {
      return obj;
    }
  }

  const writeRecursive = (node: unknown, index: number): unknown => {
    const segment = segments[index]!;
    const isLeaf = index === segments.length - 1;
    const nextValue = isLeaf ? value : writeRecursive(getChild(node, segment), index + 1);

    const expectArray = isArr(node) || isArrayIndex(segment);
    if (expectArray) {
      const nextArray = isArr(node) ? [...node] : [];
      if (isArrayIndex(segment)) {
        nextArray[Number(segment)] = nextValue;
      } else {
        (nextArray as unknown as Record<string, unknown>)[segment] = nextValue;
      }
      return nextArray;
    }

    const baseObj = isObj(node) ? { ...(node as Record<string, unknown>) } : {};
    baseObj[segment] = nextValue;
    return baseObj;
  };

  return writeRecursive(obj, 0) as T;
};

const getChild = (node: unknown, segment: string): unknown => {
  if (isArr(node) && isArrayIndex(segment)) {
    return node[Number(segment)];
  }
  if (isObj(node)) {
    return (node as Record<string, unknown>)[segment];
  }
  return undefined;
};

const isPlainObject = (value: unknown): value is Record<string, unknown> => {
  if (!isObj(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === null || proto === Object.prototype;
};

/**
 * Creates a deep clone suitable for form initial snapshots and reset operations,
 * preserving opaque browser/platform objects such as `File`, `Blob`, and functions by reference.
 *
 * @template T
 * @param {T} value - Value to clone
 * @returns {T} Cloned value
 */
export const cloneValue = <T>(value: T): T => {
  if (isNullish(value) || typeof value !== "object") {
    return value;
  }
  if (value instanceof Date) {
    return new Date(value.getTime()) as T;
  }
  if (value instanceof RegExp) {
    return new RegExp(value.source, value.flags) as T;
  }
  if (isArr(value)) {
    return value.map((item) => cloneValue(item)) as T;
  }
  if (value instanceof Map) {
    const next = new Map();
    for (const [k, v] of value.entries()) {
      next.set(cloneValue(k), cloneValue(v));
    }
    return next as T;
  }
  if (value instanceof Set) {
    const next = new Set();
    for (const item of value.values()) {
      next.add(cloneValue(item));
    }
    return next as T;
  }
  if (!isPlainObject(value)) {
    // Preserve File, Blob, FileList, DOM nodes, custom class instances by reference
    return value;
  }
  const cloned: Record<string, unknown> = {};
  for (const key of Object.keys(value)) {
    cloned[key] = cloneValue(value[key]);
  }
  return cloned as T;
};

/**
 * Deeply compares two form values for dirty-state checks.
 *
 * @param {unknown} a - First value
 * @param {unknown} b - Second value
 * @returns {boolean} True when both values are structurally equal
 */
export const deepEqual = (a: unknown, b: unknown): boolean => {
  if (Object.is(a, b)) {
    return true;
  }
  if (isNullish(a) || isNullish(b) || typeof a !== "object" || typeof b !== "object") {
    return false;
  }
  if (a instanceof Date && b instanceof Date) {
    return a.getTime() === b.getTime();
  }
  if (a instanceof RegExp && b instanceof RegExp) {
    return a.source === b.source && a.flags === b.flags;
  }
  if (isArr(a) || isArr(b)) {
    if (!isArr(a) || !isArr(b) || a.length !== b.length) {
      return false;
    }
    for (let i = 0; i < a.length; i++) {
      if (!deepEqual(a[i], b[i])) {
        return false;
      }
    }
    return true;
  }
  if (a instanceof Map && b instanceof Map) {
    if (a.size !== b.size) {
      return false;
    }
    for (const [key, val] of a.entries()) {
      if (!b.has(key) || !deepEqual(val, b.get(key))) {
        return false;
      }
    }
    return true;
  }
  if (a instanceof Set && b instanceof Set) {
    if (a.size !== b.size) {
      return false;
    }
    for (const val of a.values()) {
      if (!b.has(val)) {
        return false;
      }
    }
    return true;
  }
  if (!isPlainObject(a) || !isPlainObject(b)) {
    return false;
  }

  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) {
    return false;
  }
  for (const key of keysA) {
    if (!Object.hasOwn(b, key) || !deepEqual(a[key], b[key])) {
      return false;
    }
  }
  return true;
};
