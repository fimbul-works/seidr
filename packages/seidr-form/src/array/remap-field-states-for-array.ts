import type { FormContext } from "../context/types.js";
import { cancelPendingDebounced } from "../field/cancel-pending-debounced.js";
import { syncErrorsState } from "../state/sync-errors-state.js";
import { syncWarningsState } from "../state/sync-warnings-state.js";
import { remapBooleanState } from "./remap-boolean-state.js";
import { remapMessageMap } from "./remap-message-map.js";
import { remapPathPrefix } from "./remap-path-prefix.js";
import type { IndexMapper } from "./types.js";

/**
 * Remaps all error/warning buckets, touched/validated flags, and registered field records
 * under `path` after a structural array mutation (`prepend`, `insert`, `remove`, `swap`, `move`,
 * `replace`, `clear`), cancelling and aborting removed field records.
 *
 * @template {Record<string, unknown>} TInput - Form input values shape
 * @template TOutput - Validated/coerced output shape
 * @param {FormContext<TInput, TOutput>} ctx - Internal form context
 * @param {string} path - Normalized array field path
 * @param {IndexMapper} mapIndex - Function mapping old indices to new indices or `null`
 */
export const remapFieldStatesForArray = <TInput extends Record<string, unknown>, TOutput>(
  ctx: FormContext<TInput, TOutput>,
  path: string,
  mapIndex: IndexMapper,
): void => {
  remapMessageMap(ctx.formErrors, path, mapIndex);
  remapMessageMap(ctx.fieldErrors, path, mapIndex);
  remapMessageMap(ctx.manualErrors, path, mapIndex);
  remapMessageMap(ctx.formWarnings, path, mapIndex);
  remapMessageMap(ctx.fieldWarnings, path, mapIndex);
  remapMessageMap(ctx.manualWarnings, path, mapIndex);
  remapBooleanState(ctx.touchedMapState, path, mapIndex);
  remapBooleanState(ctx.validatedMapState, path, mapIndex);

  const snapshot = Array.from(ctx.fieldRecords.entries());
  for (const [key] of snapshot) {
    if (key.startsWith(`${path}.`)) {
      ctx.fieldRecords.delete(key);
    }
  }
  for (const [key, rec] of snapshot) {
    if (!key.startsWith(`${path}.`)) {
      continue;
    }
    const remapped = remapPathPrefix(key, path, mapIndex);
    if (remapped !== null) {
      rec.path = remapped;
      rec.handle = null;
      ctx.fieldRecords.set(remapped, rec);
    } else {
      cancelPendingDebounced(rec);
      rec.abortController?.abort();
    }
  }

  syncErrorsState(ctx);
  syncWarningsState(ctx);
};
