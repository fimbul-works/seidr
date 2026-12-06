import type { FormContext } from "../context/types.js";
import { normalizePath } from "../utils/path.js";
import { setMapFlag } from "./set-map-flag.js";

/**
 * Marks a field path as touched or untouched in `touchedMapState`.
 *
 * @template {Record<string, unknown>} TInput - Form input values shape
 * @template TOutput - Validated/coerced output shape
 * @param {FormContext<TInput, TOutput>} ctx - Internal form context
 * @param {string} rawPath - Target field path
 * @param {boolean} [touched=true] - Desired touched state
 */
export const setTouched = <TInput extends Record<string, unknown>, TOutput>(
  ctx: FormContext<TInput, TOutput>,
  rawPath: string,
  touched = true,
): void => {
  setMapFlag(ctx.touchedMapState, normalizePath(rawPath), touched);
};
