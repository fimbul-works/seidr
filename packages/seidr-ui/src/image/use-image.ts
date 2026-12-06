import { isStr, isUndef } from "@fimbul-works/hvat";
import {
  createValue,
  type DerivedValue,
  getComponentScope,
  inClient,
  isHydrating,
  isObservable,
  mergeValues,
  type ObservableValue,
  onMounted,
  onUnmounted,
  type ReactiveValue,
  SeidrError,
  unwrapValue,
} from "@fimbul-works/seidr";
import type { ImageLoadingStatus } from "./types.js";

export interface UseImageOptions {
  /**
   * The image URL to load.
   */
  src?: ReactiveValue<string | undefined | null>;

  /**
   * The delay (in ms) before displaying the image fallback.
   */
  fallbackDelay?: number;

  /**
   * CORS settings attribute for image preloading.
   */
  crossOrigin?: ReactiveValue<"anonymous" | "use-credentials" | "">;

  /**
   * Referrer policy attribute for image preloading.
   */
  referrerPolicy?: ReactiveValue<ReferrerPolicy>;

  /**
   * A callback providing information about the loading status of the image.
   */
  onLoadingStatusChange?: (status: ImageLoadingStatus) => void;
}

export interface UseImageResult {
  /**
   * The configured image URL source.
   */
  src?: ReactiveValue<string | undefined | null>;

  /**
   * CORS settings attribute configured for the image.
   */
  crossOrigin?: ReactiveValue<"anonymous" | "use-credentials" | "">;

  /**
   * Referrer policy attribute configured for the image.
   */
  referrerPolicy?: ReactiveValue<ReferrerPolicy>;

  /**
   * The reactive loading status of the image.
   */
  status: ObservableValue<ImageLoadingStatus>;

  /**
   * Whether the image has finished loading successfully.
   */
  isLoaded: DerivedValue<boolean>;

  /**
   * Whether loading the image resulted in an error (or src was empty).
   */
  isError: DerivedValue<boolean>;

  /**
   * Whether the fallback should be rendered (status !== "loaded" and delay has passed).
   */
  canRenderFallback: DerivedValue<boolean>;
}

/**
 * Headless hook providing reactive state management and image preloading.
 */
export function useImage({
  src,
  fallbackDelay,
  crossOrigin,
  referrerPolicy,
  onLoadingStatusChange,
}: UseImageOptions = {}): UseImageResult {
  if (!getComponentScope()) {
    throw new SeidrError("useImage must be called inside a component scope");
  }

  const status = createValue<ImageLoadingStatus>("idle");
  const hasDelay = !isUndef(fallbackDelay) && fallbackDelay > 0;
  const delayPassed = hasDelay ? createValue(false) : undefined;

  const setStatus = (next: ImageLoadingStatus) => {
    if (status() === next) return;
    status(next);
    onLoadingStatusChange?.(next);
  };

  const hydrating = isHydrating();

  inClient(() => {
    let active = true;
    let current: HTMLImageElement | null = null;
    let delayTimer: number | undefined;

    const clearDelayTimer = () => {
      if (!isUndef(delayTimer)) {
        window.clearTimeout(delayTimer);
        delayTimer = undefined;
      }
    };

    const cleanupImage = () => {
      if (current) {
        current.onload = null;
        current.onerror = null;
        current = null;
      }
    };

    const resetDelayTimer = () => {
      if (!delayPassed) return;
      clearDelayTimer();
      delayPassed(false);
      delayTimer = window.setTimeout(() => {
        delayTimer = undefined;
        if (active) {
          delayPassed(true);
        }
      }, fallbackDelay);
    };

    const resolveUrl = (v: unknown): string | undefined => (isStr(v) && v.trim().length > 0 ? v : undefined);

    const loadImage = (rawUrl: unknown) => {
      cleanupImage();
      resetDelayTimer();

      const url = resolveUrl(rawUrl);
      if (!url) {
        setStatus("error");
        return;
      }

      const image = new window.Image();
      current = image;

      const resolvedCrossOrigin = unwrapValue(crossOrigin);
      const resolvedReferrerPolicy = unwrapValue(referrerPolicy);
      if (!isUndef(resolvedCrossOrigin)) {
        image.crossOrigin = resolvedCrossOrigin;
      }
      if (!isUndef(resolvedReferrerPolicy)) {
        image.referrerPolicy = resolvedReferrerPolicy;
      }

      image.onload = () => {
        if (!active || current !== image) return;
        cleanupImage();
        setStatus("loaded");
      };
      image.onerror = () => {
        if (!active || current !== image) return;
        cleanupImage();
        setStatus("error");
      };

      image.src = url;

      // Often true immediately for cached images, which avoids a loading/fallback flash
      if (image.complete) {
        const resolvedStatus = image.naturalWidth > 0 ? "loaded" : "error";
        cleanupImage();
        setStatus(resolvedStatus);
      } else {
        setStatus("loading");
      }
    };

    let unbindSrc: (() => void) | undefined;
    const startLoading = () => {
      if (!active) return;
      if (isObservable<string | undefined | null>(src)) {
        unbindSrc = src.bind((next) => {
          if (active) {
            loadImage(next);
          }
        });
      } else {
        loadImage(src);
      }
    };

    if (hydrating) {
      onMounted(startLoading);
    } else {
      startLoading();
    }

    onUnmounted(() => {
      active = false;
      unbindSrc?.();
      cleanupImage();
      clearDelayTimer();
    });
  });

  const canRenderFallback = delayPassed
    ? mergeValues(() => delayPassed() && status() !== "loaded", {
        parents: [delayPassed, status],
      })
    : status.as((s) => s !== "loaded");

  return {
    src,
    crossOrigin,
    referrerPolicy,
    status,
    isLoaded: status.as((s) => s === "loaded"),
    isError: status.as((s) => s === "error"),
    canRenderFallback,
  };
}
