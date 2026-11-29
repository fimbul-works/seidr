import { createValue, inClient, isObservable, onUnmounted, unwrapValue, useId } from "@fimbul-works/seidr";
import { DATA_COMPONENT_TOAST } from "../constants.js";
import { combineReactive, mapReactive } from "../utils/reactive.js";
import { TOAST_INTL_TRANSLATIONS } from "./toast.intl.js";
import { toastStore } from "./toast-store.js";
import type { UseToastOptions, UseToastResult } from "./types.js";
import { isUndef } from "@fimbul-works/hvat";

/**
 * Headless state and logic coordinator for an individual Toast item.
 */
export function useToast(options: UseToastOptions): UseToastResult {
  const {
    id: customId,
    toastId,
    region,
    translations = TOAST_INTL_TRANSLATIONS,
    priority = "high",
    duration: rawDuration,
    persistent: rawPersistent = false,
    onPause,
    onResume,
    onSwipeStart,
    onSwipeMove,
    onSwipeCancel,
    onSwipeEnd,
    onEscapeKeyDown,
    dataComponent = DATA_COMPONENT_TOAST,
  } = options;

  const id = customId ?? useId(dataComponent);

  const isOpenState = createValue(true, { hydrate: false });
  const titleIdState = createValue<string | undefined>(undefined, { hydrate: false });
  const descriptionIdState = createValue<string | undefined>(undefined, { hydrate: false });

  const initialIsUpdated = Boolean(toastStore.get(toastId)?.update);
  const isAnimationEnabledState = createValue(!initialIsUpdated, { hydrate: false });

  const isPersistent = mapReactive(rawPersistent, Boolean);

  const duration = combineReactive([rawDuration, region?.duration], () => {
    const override = unwrapValue(rawDuration);
    if (!isUndef(override)) {
      return Number(override);
    }
    return region ? unwrapValue(region.duration) : 5000;
  });

  const swipeDirection = region ? region.swipeDirection : "right";
  const swipeThreshold = region ? region.swipeThreshold : 50;

  const isPaused = () => region?.isPaused() ?? false;

  let closeTimerId: ReturnType<typeof setTimeout> | undefined;
  let closeTimerStartTime = Date.now();
  let closeTimerRemainingTime = unwrapValue(duration);

  const clearTimer = () => {
    if (!isUndef(closeTimerId)) {
      clearTimeout(closeTimerId);
      closeTimerId = undefined;
    }
  };

  const close = () => {
    if (!isOpenState()) return;
    isOpenState(false);
    isAnimationEnabledState(true);
    clearTimer();
    toastStore.remove(toastId);
  };

  const startTimer = (ms: number) => {
    inClient(() => {
      if (!isOpenState() || !ms || ms <= 0 || unwrapValue(isPersistent)) {
        return;
      }
      clearTimer();
      closeTimerStartTime = Date.now();
      closeTimerId = setTimeout(close, ms);
    });
  };

  const pauseTimer = () => {
    inClient(() => {
      if (unwrapValue(isPersistent) || isUndef(closeTimerId)) return;
      const elapsedTime = Math.max(0, Date.now() - closeTimerStartTime);
      closeTimerRemainingTime = Math.max(0, closeTimerRemainingTime - elapsedTime);
      clearTimer();
      onPause?.();
    });
  };

  const resumeTimer = () => {
    inClient(() => {
      if (!isOpenState() || unwrapValue(isPersistent) || isPaused()) return;
      startTimer(closeTimerRemainingTime);
      onResume?.();
    });
  };

  inClient(() => {
    // Start initial timer if not paused and not persistent
    if (isOpenState() && !isPaused() && !unwrapValue(isPersistent)) {
      closeTimerRemainingTime = unwrapValue(duration);
      startTimer(closeTimerRemainingTime);
    }

    const unwatchDuration = isObservable(duration)
      ? duration.watch((newDuration) => {
          closeTimerRemainingTime = newDuration;
          if (isOpenState() && !isPaused() && !unwrapValue(isPersistent)) {
            startTimer(newDuration);
          } else {
            clearTimer();
          }
        })
      : undefined;

    const unwatchPersistent = isObservable(isPersistent)
      ? isPersistent.watch((persistentVal) => {
          if (persistentVal) {
            if (!isUndef(closeTimerId)) {
              const elapsedTime = Math.max(0, Date.now() - closeTimerStartTime);
              closeTimerRemainingTime = Math.max(0, closeTimerRemainingTime - elapsedTime);
              clearTimer();
            }
          } else if (isOpenState() && !isPaused()) {
            startTimer(closeTimerRemainingTime);
          }
        })
      : undefined;

    const unwatchPaused = region?.isPaused.watch((paused) => {
      if (paused) {
        pauseTimer();
      } else {
        resumeTimer();
      }
    });

    let isTrackedInStore = !isUndef(toastStore.get(toastId));
    const unwatchStore = toastStore.toasts.watch((list) => {
      const current = list.find((t) => t.id === toastId);
      if (current) {
        isTrackedInStore = true;
        if (current.dismiss) {
          close();
        }
      } else if (isTrackedInStore) {
        isTrackedInStore = false;
        close();
      }
    });

    onUnmounted(() => {
      clearTimer();
      unwatchDuration?.();
      unwatchPersistent?.();
      unwatchPaused?.();
      unwatchStore();
    });
  });

  const generateId = (part: string) => `${id}-${part}`;

  const registerTitleId = (newTitleId: string) => {
    titleIdState(newTitleId);
    return () => titleIdState(undefined);
  };

  const registerDescriptionId = (newDescId: string) => {
    descriptionIdState(newDescId);
    return () => descriptionIdState(undefined);
  };

  return {
    id,
    toastId,
    dataComponent,
    translations,
    region,
    isOpen: isOpenState,
    priority,
    duration,
    isPersistent,
    isAnimationEnabled: isAnimationEnabledState,
    swipeDirection,
    swipeThreshold,
    titleId: titleIdState,
    descriptionId: descriptionIdState,
    closeTimerStartTime: () => closeTimerStartTime,
    close,
    generateId,
    registerTitleId,
    registerDescriptionId,
    onSwipeStart,
    onSwipeMove,
    onSwipeCancel,
    onSwipeEnd,
    onEscapeKeyDown,
  };
}
