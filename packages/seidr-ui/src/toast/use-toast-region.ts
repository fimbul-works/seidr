import { createValue, isValue, mergeValues, useId } from "@fimbul-works/seidr";
import { DATA_COMPONENT_TOAST } from "../constants.js";
import { mapReactive } from "../utils/reactive.js";
import { TOAST_HOTKEY_PLACEHOLDER, TOAST_REGION_INTL_TRANSLATIONS } from "./toast.intl.js";
import { toastStore } from "./toast-store.js";
import type { UseToastRegionOptions, UseToastRegionResult } from "./types.js";

/**
 * Headless state and logic coordinator for a ToastRegion.
 */
export function useToastRegion(options: UseToastRegionOptions = {}): UseToastRegionResult {
  const {
    id: customId,
    translations = TOAST_REGION_INTL_TRANSLATIONS,
    ariaLabel: rawARIALabel,
    hotkey = ["altKey", "KeyT"],
    duration: rawDuration = 5000,
    limit: rawLimit = 3,
    swipeDirection = "right",
    swipeThreshold: rawSwipeThreshold = 50,
    pauseOnInteraction: rawPauseOnInteraction = true,
    pauseOnPageIdle: rawPauseOnPageIdle = true,
    topLayer: rawTopLayer = true,
    regionId,
    dataComponent = DATA_COMPONENT_TOAST,
  } = options;

  const id = customId ?? useId(`${dataComponent}-region`);
  const isPausedState = createValue(false, { hydrate: false });

  const duration = mapReactive(rawDuration, Number);
  const limit = mapReactive(rawLimit, Number);
  const swipeThreshold = mapReactive(rawSwipeThreshold, Number);
  const pauseOnInteraction = mapReactive(rawPauseOnInteraction, Boolean);
  const pauseOnPageIdle = mapReactive(rawPauseOnPageIdle, Boolean);
  const topLayer = mapReactive(rawTopLayer, Boolean);

  const toasts = isValue(limit)
    ? mergeValues(
        () =>
          toastStore
            .toasts()
            .filter((toast) => toast.region === regionId && !toast.dismiss)
            .slice(0, limit()),
        { parents: [toastStore.toasts, limit] },
      )
    : toastStore.toasts.as((list) =>
        list.filter((toast) => toast.region === regionId && !toast.dismiss).slice(0, limit),
      );

  const hasToasts = toasts.as((list) => list.length > 0);

  const hotkeyLabel = hotkey.join("+").replace(/Key/g, "").replace(/Digit/g, "");

  const ariaLabel = mapReactive(rawARIALabel, (customLabel) => {
    const template = customLabel || translations.notifications(TOAST_HOTKEY_PLACEHOLDER);
    return template.replace(TOAST_HOTKEY_PLACEHOLDER, hotkeyLabel);
  });

  const pauseAllTimer = () => {
    isPausedState(true);
  };

  const resumeAllTimer = () => {
    isPausedState(false);
  };

  const generateId = (part: string) => `${id}-${part}`;

  return {
    id,
    regionId,
    dataComponent,
    isPaused: isPausedState.as((v) => v),
    toasts,
    hasToasts,
    hotkey,
    ariaLabel,
    duration,
    swipeDirection,
    swipeThreshold,
    pauseOnInteraction,
    pauseOnPageIdle,
    topLayer,
    pauseAllTimer,
    resumeAllTimer,
    generateId,
  };
}
