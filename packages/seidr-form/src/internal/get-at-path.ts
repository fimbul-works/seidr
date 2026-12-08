import { isArr, isObj } from "@fimbul-works/hvat";
import { UNSAFE_SEGMENTS } from "../constants.js";
import type { FormPath } from "../types.js";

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
