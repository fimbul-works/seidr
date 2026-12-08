import { isObj, isSym } from "@fimbul-works/hvat";
import type { StandardSchemaV1PathSegment } from "./types.js";

/**
 * Converts a Standard Schema issue path into a dot-joined lookup key (`""` for root issues).
 *
 * @param {ReadonlyArray<PropertyKey | StandardSchemaV1PathSegment> | undefined} path - Issue path segments
 * @returns {string} Dot-joined path key
 */
export const issuePathToKey = (path?: ReadonlyArray<PropertyKey | StandardSchemaV1PathSegment>): string => {
  if (!path || path.length === 0) {
    return "";
  }
  const parts: string[] = [];
  for (const segment of path) {
    const key = isObj(segment) && "key" in segment ? segment.key : segment;
    parts.push(isSym(key) ? (key.description ?? String(key)) : String(key));
  }
  return parts.join(".");
};
