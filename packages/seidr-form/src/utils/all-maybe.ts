import { isPromLike } from "@fimbul-works/hvat";

/**
 * Collects an array of synchronous or Promise-like values without forcing `Promise.all`
 * when every item is synchronous, avoiding unnecessary async state transitions.
 *
 * @template T - Element type of the input items
 * @param {Array<T | Promise<T>>} items - Mixed array of synchronous values and promises
 * @returns {T[] | Promise<T[]>} Array of resolved values, synchronously when possible
 */
export const allMaybe = <T>(items: Array<T | Promise<T>>): T[] | Promise<T[]> => {
  if (items.length === 1) {
    const first = items[0]!;
    return isPromLike<T>(first) ? (first.then((resolved) => [resolved]) as Promise<T[]>) : [first];
  }
  if (items.some(isPromLike)) {
    return Promise.all(items);
  }
  return items as T[];
};
