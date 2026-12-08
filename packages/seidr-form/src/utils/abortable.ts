/** Latest-wins AbortSignal coordinator for user-managed async request cancellation. */
export interface AbortableController {
  /** Aborts any active signal and returns a fresh `AbortSignal`. */
  readonly next: () => AbortSignal;
  /** Aborts the currently active signal if any. */
  readonly abort: () => void;
  /** The currently active signal, or `undefined` if none is active. */
  readonly signal: AbortSignal | undefined;
}

/**
 * Creates a small utility that manages an `AbortController` where each `next()`
 * aborts the previous controller and yields a fresh `AbortSignal`.
 *
 * @returns {AbortableController} Abortable controller handle
 */
export const createAbortable = (): AbortableController => {
  let controller: AbortController | undefined;
  return {
    get signal() {
      return controller?.signal;
    },
    next: () => {
      controller?.abort();
      controller = new AbortController();
      return controller.signal;
    },
    abort: () => {
      controller?.abort();
      controller = undefined;
    },
  };
};
