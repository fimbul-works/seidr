import type { FormPath } from "../types.js";

/**
 * Joins tuple path segments into a canonical dot string (`"items.0.title"`).
 *
 * @param {FormPath} path - Tuple path
 * @returns {string} Dot-joined path key
 */
export const pathKey = (path: FormPath): string => path.join(".");
