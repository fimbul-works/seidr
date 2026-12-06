import { isArr, isNullish } from "@fimbul-works/hvat";

/**
 * Recursively walks plain objects and arrays in `node` and marks every reachable dot path
 * as `true` in `target` (used after full-form validation so `showValidState` applies to all fields).
 *
 * @param {unknown} node - Current value node being traversed
 * @param {string} prefix - Accumulated dot-separated path prefix
 * @param {Record<string, boolean>} target - Mutable map receiving validated path flags
 */
export const markValuePathsValidated = (node: unknown, prefix: string, target: Record<string, boolean>): void => {
  if (isNullish(node) || typeof node !== "object") {
    if (prefix) {
      target[prefix] = true;
    }
    return;
  }
  if (isArr(node)) {
    if (prefix) {
      target[prefix] = true;
    }
    for (let i = 0; i < node.length; i++) {
      const nextPrefix = prefix ? `${prefix}.${i}` : `${i}`;
      markValuePathsValidated(node[i], nextPrefix, target);
    }
    return;
  }
  const proto = Object.getPrototypeOf(node);
  if (proto !== null && proto !== Object.prototype) {
    if (prefix) {
      target[prefix] = true;
    }
    return;
  }
  if (prefix) {
    target[prefix] = true;
  }
  for (const key of Object.keys(node)) {
    const nextPrefix = prefix ? `${prefix}.${key}` : key;
    markValuePathsValidated((node as Record<string, unknown>)[key], nextPrefix, target);
  }
};
