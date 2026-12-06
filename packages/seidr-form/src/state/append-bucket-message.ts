/**
 * Appends a non-empty message to `bucket` under `path` while deduplicating identical messages.
 *
 * @param {Map<string, string[]>} bucket - Target error or warning bucket keyed by normalized field path
 * @param {string} path - Normalized dot-separated field path
 * @param {string} msg - Message string to append
 */
export const appendBucketMessage = (bucket: Map<string, string[]>, path: string, msg: string): void => {
  if (!msg) {
    return;
  }
  const existing = bucket.get(path);
  if (existing) {
    if (!existing.includes(msg)) {
      existing.push(msg);
    }
  } else {
    bucket.set(path, [msg]);
  }
};
