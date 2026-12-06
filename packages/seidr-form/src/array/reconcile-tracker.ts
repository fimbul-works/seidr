import type { FormContext } from "../context/types.js";
import type { ArrayTracker } from "./types.js";

/**
 * Synchronizes the internal `ArrayTracker` for `path` with `currentItems`, preserving
 * existing stable keys by position when length matches or shrinks and minting new keys
 * for newly appended elements.
 *
 * @template TItem - Array item type
 * @template {Record<string, unknown>} TInput - Form input values shape
 * @template TOutput - Validated/coerced output shape
 * @param {FormContext<TInput, TOutput>} ctx - Internal form context
 * @param {string} path - Normalized array field path
 * @param {TItem[]} currentItems - Current array items snapshot
 * @returns {ArrayTracker<TItem>} Synchronized tracker for `path`
 */
export const reconcileTracker = <TItem, TInput extends Record<string, unknown>, TOutput>(
  ctx: FormContext<TInput, TOutput>,
  path: string,
  currentItems: TItem[],
): ArrayTracker<TItem> => {
  let tracker = ctx.arrayTrackers.get(path) as ArrayTracker<TItem> | undefined;
  if (!tracker) {
    tracker = { entries: [], nextId: 1 };
    ctx.arrayTrackers.set(path, tracker as ArrayTracker<unknown>);
  }

  if (tracker.entries.length === currentItems.length) {
    tracker.entries = tracker.entries.map((entry, idx) => ({
      key: entry.key,
      item: currentItems[idx]!,
    }));
  } else if (currentItems.length < tracker.entries.length) {
    tracker.entries = currentItems.map((item, idx) => ({
      key: tracker!.entries[idx]?.key ?? `${path}:${tracker!.nextId++}`,
      item,
    }));
  } else {
    tracker.entries = currentItems.map((item, idx) =>
      idx < tracker!.entries.length
        ? { key: tracker!.entries[idx]!.key, item }
        : { key: `${path}:${tracker!.nextId++}`, item },
    );
  }

  return tracker;
};
