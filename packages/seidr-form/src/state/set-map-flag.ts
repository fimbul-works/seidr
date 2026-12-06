import type { Value } from "@fimbul-works/seidr";

/**
 * Updates a boolean flag for `path` in a reactive record map without triggering redundant
 * reactivity notifications when the flag value is unchanged.
 *
 * @param {Value<Record<string, boolean>>} state - Reactive boolean map state atom
 * @param {string} path - Normalized field path
 * @param {boolean} flag - Desired boolean flag (`false` removes the key from the map)
 */
export const setMapFlag = (state: Value<Record<string, boolean>>, path: string, flag: boolean): void => {
  const prev = state();
  if (Boolean(prev[path]) === flag) {
    return;
  }
  if (flag) {
    state({ ...prev, [path]: true });
  } else {
    const next = { ...prev };
    delete next[path];
    state(next);
  }
};
