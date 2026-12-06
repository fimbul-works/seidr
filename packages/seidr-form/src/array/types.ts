/** Tracked entry pairing a stable unique key with the array item value. */
export interface TrackedArrayEntry<TItem> {
  key: string;
  item: TItem;
}

/** Internal tracker preserving stable item keys across array mutations. */
export interface ArrayTracker<TItem> {
  entries: TrackedArrayEntry<TItem>[];
  nextId: number;
}

/** Maps an old array item index to its new index, or `null` when removed. */
export type IndexMapper = (oldIdx: number) => number | null;
