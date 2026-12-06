/**
 * Combines multiple separated message buckets (e.g. form, field, and manual buckets) into a
 * single plain record keyed by field path, deduplicating identical messages per path.
 *
 * @param {...Array<ReadonlyMap<string, string[]>>} buckets - Ordered buckets to merge
 * @returns {Record<string, string[]>} Merged path-to-messages map
 */
export const mergeBuckets = (...buckets: Array<ReadonlyMap<string, string[]>>): Record<string, string[]> => {
  const result: Record<string, string[]> = {};
  for (const bucket of buckets) {
    for (const [path, list] of bucket.entries()) {
      if (list.length === 0) {
        continue;
      }
      const target = (result[path] ??= []);
      for (const msg of list) {
        if (!target.includes(msg)) {
          target.push(msg);
        }
      }
    }
  }
  return result;
};
