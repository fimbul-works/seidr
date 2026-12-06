import { remapPathPrefix } from "./remap-path-prefix.js";
import type { IndexMapper } from "./types.js";

/**
 * Rekeys entries in an error or warning message `Map` that belong to `arrayPath` according
 * to `mapIndex`, deleting entries whose items were removed.
 *
 * @param {Map<string, string[]>} source - Mutable message map keyed by field path
 * @param {string} arrayPath - Normalized array field path prefix
 * @param {IndexMapper} mapIndex - Index mapper for array mutation
 */
export const remapMessageMap = (source: Map<string, string[]>, arrayPath: string, mapIndex: IndexMapper): void => {
  const snapshot = Array.from(source.entries());
  for (const [key] of snapshot) {
    if (key.startsWith(`${arrayPath}.`)) {
      source.delete(key);
    }
  }
  for (const [key, val] of snapshot) {
    if (!key.startsWith(`${arrayPath}.`)) {
      continue;
    }
    const nextKey = remapPathPrefix(key, arrayPath, mapIndex);
    if (nextKey !== null) {
      source.set(nextKey, val);
    }
  }
};
