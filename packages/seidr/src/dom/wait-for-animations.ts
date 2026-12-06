import { isFn } from "@fimbul-works/hvat";

/**
 * Options for {@link waitForAnimations}.
 */
export interface WaitForAnimationsOptions {
  /** Optional AbortSignal to cancel running animations immediately. */
  signal?: AbortSignal;
  /** Whether to include descendant element animations via `el.getAnimations({ subtree })`. @default false */
  subtree?: boolean;
}

/**
 * Waits for any running CSS animations, CSS transitions, or Web Animations on an element.
 * Returns `undefined` synchronously if the element has no active animations (or in environments
 * without Web Animations API support), keeping synchronous teardown zero-overhead.
 *
 * @param {Element | null | undefined} el - Target DOM element
 * @param {WaitForAnimationsOptions} [options] - Optional abort signal and subtree flag
 * @returns {Promise<void> | undefined} Promise resolving when animations finish or abort, or `undefined` synchronously
 */
export function waitForAnimations(
  el: Element | null | undefined,
  options: WaitForAnimationsOptions = {},
): Promise<void> | undefined {
  const { signal, subtree = false } = options;

  if (!el || !isFn(el.getAnimations) || signal?.aborted) {
    return;
  }

  // Force style recalc so newly added exit classes or data-* attributes start CSS animations immediately
  if ("offsetHeight" in el) {
    void (el as HTMLElement).offsetHeight;
  }

  const anims = el.getAnimations({ subtree });
  if (anims.length === 0) {
    return;
  }

  return new Promise<void>((resolve) => {
    let settled = false;

    const finish = () => {
      if (settled) {
        return;
      }
      settled = true;
      signal?.removeEventListener("abort", onAbort);
      resolve();
    };

    const onAbort = () => {
      anims.forEach((anim) => {
        try {
          anim.cancel();
        } catch {
          // Ignore already-finished animations
        }
      });
      finish();
    };

    if (signal) {
      if (signal.aborted) {
        onAbort();
        return;
      }
      signal.addEventListener("abort", onAbort, { once: true });
    }

    Promise.allSettled(anims.map((a) => a.finished)).then(finish);
  });
}
