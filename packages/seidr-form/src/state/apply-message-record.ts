import { normalizePath } from "../utils/path.js";
import { toMessages } from "../utils/to-messages.js";
import { appendBucketMessage } from "./append-bucket-message.js";

/**
 * Normalizes keys in a path-to-message record and appends all non-empty messages into `bucket`.
 *
 * @param {Map<string, string[]>} bucket - Target error or warning bucket
 * @param {Record<string, string | string[]>} record - Map of raw field paths to message(s)
 */
export const applyMessageRecord = (bucket: Map<string, string[]>, record: Record<string, string | string[]>): void => {
  for (const [rawKey, msg] of Object.entries(record)) {
    const path = normalizePath(rawKey);
    if (!path) {
      continue;
    }
    for (const entry of toMessages(msg)) {
      appendBucketMessage(bucket, path, entry);
    }
  }
};
