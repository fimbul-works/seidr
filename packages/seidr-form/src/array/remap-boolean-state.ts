import type { Value } from "@fimbul-works/seidr";
import { remapPathPrefix } from "./remap-path-prefix.js";
import type { IndexMapper } from "./types.js";

/**
 * Rekeys boolean flag entries (e.g. `touchedMapState`, `validatedMapState`) under `arrayPath`
 * according to `mapIndex`, updating `state` only when at least one key belonged to `arrayPath`.
 *
 * @param {Value<Record<string, boolean>>} state - Reactive boolean flag map atom
 * @param {string} arrayPath - Normalized array field path prefix
 * @param {IndexMapper} mapIndex - Index mapper for array mutation
 */
export const remapBooleanState = (
  state: Value<Record<string, boolean>>,
  arrayPath: string,
  mapIndex: IndexMapper,
): void => {
  const prev = state();
  let changed = false;
  const next: Record<string, boolean> = {};
  for (const [key, val] of Object.entries(prev)) {
    if (!key.startsWith(`${arrayPath}.`)) {
      next[key] = val;
      continue;
    }
    changed = true;
    const remapped = remapPathPrefix(key, arrayPath, mapIndex);
    if (remapped !== null) {
      next[remapped] = val;
    }
  }
  if (changed) {
    state(next);
  }
};
