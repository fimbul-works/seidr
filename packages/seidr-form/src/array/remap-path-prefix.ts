import type { IndexMapper } from "./types.js";

/**
 * Rewrites the array index segment of `fullPath` under `arrayPath` using `mapIndex`.
 * Returns `null` when `mapIndex` signals the item was removed, or `fullPath` unchanged
 * when `fullPath` does not belong to `arrayPath`.
 *
 * @param {string} fullPath - Full normalized field path
 * @param {string} arrayPath - Normalized array field path prefix
 * @param {IndexMapper} mapIndex - Function mapping an old item index to a new index or `null`
 * @returns {string | null} Remapped field path, or `null` if the item was removed
 */
export const remapPathPrefix = (fullPath: string, arrayPath: string, mapIndex: IndexMapper): string | null => {
  const prefix = `${arrayPath}.`;
  if (!fullPath.startsWith(prefix)) {
    return fullPath;
  }
  const rest = fullPath.slice(prefix.length);
  const dotIdx = rest.indexOf(".");
  const idxSegment = dotIdx === -1 ? rest : rest.slice(0, dotIdx);
  if (!/^(0|[1-9]\d*)$/.test(idxSegment)) {
    return fullPath;
  }
  const oldIndex = Number(idxSegment);
  const nextIndex = mapIndex(oldIndex);
  if (nextIndex === null) {
    return null;
  }
  const suffix = dotIdx === -1 ? "" : rest.slice(dotIdx);
  return `${prefix}${nextIndex}${suffix}`;
};
