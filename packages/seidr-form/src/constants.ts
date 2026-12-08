/** Internal store property key. */
export const INTERNAL = "~internal" as const;

/** Disallowed object traversal keys guarded during nested path writes/reads. */
export const UNSAFE_SEGMENTS = new Set(["__proto__", "constructor", "prototype"]);

/** Query selector matching the first focusable control inside a composite wrapper. */
export const FOCUSABLE_SELECTOR =
  'input:not([disabled]):not([type="hidden"]),textarea:not([disabled]),select:not([disabled]),button:not([disabled]),[tabindex]:not([tabindex="-1"]):not([disabled])';
