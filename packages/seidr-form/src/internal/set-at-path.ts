import { isArr, isNum, isObj } from "@fimbul-works/hvat";
import { UNSAFE_SEGMENTS } from "../constants.js";
import type { FormPath } from "../types.js";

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
