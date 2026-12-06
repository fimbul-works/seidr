import { isStr, isUndef } from "@fimbul-works/hvat";

/**
 * Normalizes an optional single message or list of messages into a clean array of non-empty strings.
 *
 * @param {string | string[] | undefined} message - Raw error or warning message input
 * @returns {string[]} Array of non-empty message strings
 */
export const toMessages = (message: string | string[] | undefined): string[] => {
  if (isUndef(message)) {
    return [];
  }
  if (isStr(message)) {
    return message.length > 0 ? [message] : [];
  }
  return message.filter((item) => isStr(item) && item.length > 0);
};
