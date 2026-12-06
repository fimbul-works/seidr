import { isPromLike } from "@fimbul-works/hvat";

/**
 * Applies `fn` to a synchronous value immediately or chains onto a Promise-like value.
 * Preserves synchronous execution when `value` is not Promise-like so synchronous validators
 * do not introduce extra microtask ticks or flip `isValidating`.
 *
 * @template A - Input value type
 * @template B - Mapped output value type
 * @param {A | Promise<A>} value - Synchronous value or Promise-like value
 * @param {(resolved: A) => B | Promise<B>} fn - Continuation applied to the resolved value
 * @returns {B | Promise<B>} Mapped synchronous value or Promise resolving to the mapped value
 */
export const thenMaybe = <A, B>(value: A | Promise<A>, fn: (resolved: A) => B | Promise<B>): B | Promise<B> => {
  if (isPromLike<A>(value)) {
    return value.then(fn) as Promise<B>;
  }
  return fn(value);
};
