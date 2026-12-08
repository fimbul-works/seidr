import { isNum, isObj, isSym } from "@fimbul-works/hvat";
import type { FormPath } from "../types.js";
import type { StandardSchemaV1PathSegment } from "./types.js";

/**
 * Converts a Standard Schema issue path into a normalized `FormPath` tuple (`undefined` for root issues).
 *
 * @param {ReadonlyArray<PropertyKey | StandardSchemaV1PathSegment> | undefined} path - Issue path segments
 * @returns {FormPath | undefined} Tuple path or `undefined` when empty
 */
export const issuePathToFormPath = (
  path?: ReadonlyArray<PropertyKey | StandardSchemaV1PathSegment>,
): FormPath | undefined => {
  if (!path || path.length === 0) {
    return undefined;
  }
  const parts: Array<string | number> = [];
  for (const segment of path) {
    const key = isObj(segment) && "key" in segment ? segment.key : segment;
    if (isNum(key)) {
      parts.push(key);
    } else if (isSym(key)) {
      parts.push(key.description ?? String(key));
    } else {
      parts.push(String(key));
    }
  }
  return parts;
};
