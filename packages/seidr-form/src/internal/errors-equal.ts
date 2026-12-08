/**
 * Checks whether two string error arrays are shallowly equal.
 *
 * @param {readonly string[]} a - First list
 * @param {readonly string[]} b - Second list
 * @returns {boolean} True when lengths and elements match
 */
export const errorsEqual = (a: readonly string[], b: readonly string[]): boolean =>
  a.length === b.length && a.every((msg, idx) => msg === b[idx]);
