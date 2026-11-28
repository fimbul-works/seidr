import {
  type CleanupFunction,
  createRef,
  createValue,
  getAppState,
  getComponentScope,
  getDocument,
  inClient,
  isObservable,
  isServer,
  type ObservableValue,
  onUnmounted,
  type ReactiveValue,
  unwrapValue,
  useId,
} from "@fimbul-works/seidr";
import { getEventPoint, getSafePolygon, isPointInPolygon } from "../popper/polygon.js";
import type { Placement } from "../popper/types.js";
import { usePopper } from "../popper/use-popper.js";
import { createDisclosureState } from "../utils/disclosure.js";
import { contains, getOwnerWindow } from "../utils/dom.js";
import { mapReactive } from "../utils/reactive.js";
import type { UseTooltipOptions, UseTooltipResult } from "./types.js";

interface TooltipAppState {
  activeTooltips: Map<string, (immediate?: boolean) => void>;
  mountedTooltips: Set<string>;
  tooltipsCounter: number;
  warmedUp: boolean;
  warmUpTimeout: ReturnType<typeof setTimeout> | undefined;
  warmUpOwner: string | undefined;
  coolDownTimeout: ReturnType<typeof setTimeout> | undefined;
  coolDownOwner: string | undefined;
  skipDelayTimeout: ReturnType<typeof setTimeout> | undefined;
  skipDelayOwner: string | undefined;
}

const tooltipAppStateMap = new WeakMap<object, TooltipAppState>();
const fallbackAppStateKey: object = {};

function createTooltipAppState(): TooltipAppState {
  return {
    activeTooltips: new Map<string, (immediate?: boolean) => void>(),
    mountedTooltips: new Set<string>(),
    tooltipsCounter: 0,
    warmedUp: false,
    warmUpTimeout: undefined,
    warmUpOwner: undefined,
    coolDownTimeout: undefined,
    coolDownOwner: undefined,
    skipDelayTimeout: undefined,
    skipDelayOwner: undefined,
  };
}

function getTooltipAppState(): TooltipAppState {
  let key: object | undefined;
  try {
    key = getAppState();
  } catch {
    key = undefined;
  }
  const resolvedKey = key ?? fallbackAppStateKey;
  let state = tooltipAppStateMap.get(resolvedKey);
  if (!state) {
    state = createTooltipAppState();
    tooltipAppStateMap.set(resolvedKey, state);
  }
  return state;
}

/**
 * Resets AppState-scoped tooltip warmup/cooldown timers (useful in unit tests).
 */
export function resetTooltipGlobalState(): void {
  const state = getTooltipAppState();
  state.activeTooltips.clear();
  state.mountedTooltips.clear();
  state.warmedUp = false;
  if (state.warmUpTimeout !== undefined) {
    clearTimeout(state.warmUpTimeout);
    state.warmUpTimeout = undefined;
  }
  state.warmUpOwner = undefined;
  if (state.coolDownTimeout !== undefined) {
    clearTimeout(state.coolDownTimeout);
    state.coolDownTimeout = undefined;
  }
  state.coolDownOwner = undefined;
  if (state.skipDelayTimeout !== undefined) {
    clearTimeout(state.skipDelayTimeout);
    state.skipDelayTimeout = undefined;
  }
  state.skipDelayOwner = undefined;
}

/**
 * Headless reactive coordinator for a Tooltip component.
 */
export function useTooltip(options: UseTooltipOptions = {}): UseTooltipResult {
  const {
    id: customId,
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    disabled,
    triggerOnFocusOnly: triggerOnFocusOnlyProp,
    openDelay = 700,
    closeDelay = 300,
    skipDelayDuration = 300,
    ignoreSafeArea = false,
    forceMount: forceMountProp,
    portalTarget,
    placement = "top",
    gutter = 8,
    onCurrentPlacementChange,
    ...popperRest
  } = options;

  const groupState = getTooltipAppState();
  const id = customId ?? useId("Tooltip");
  const tooltipInternalKey = `${++groupState.tooltipsCounter}`;

  const contentId = createValue<string | undefined>(undefined, { hydrate: false });

  const registerContentId = (newId: ReactiveValue<string> | ObservableValue<string | undefined>): CleanupFunction => {
    if (isObservable<string | undefined>(newId)) {
      const unbind = newId.bind((val) => {
        contentId(val);
      });
      return () => {
        unbind();
        contentId(undefined);
      };
    }
    contentId(newId);
    return () => {
      if (contentId() === newId) {
        contentId(undefined);
      }
    };
  };

  const triggerRef = createRef<HTMLElement>();
  const contentRef = createRef<HTMLElement>();

  const disclosure = createDisclosureState({
    open: openProp,
    defaultOpen,
    onOpenChange,
  });

  const isDisabled: ReactiveValue<boolean> = disabled === undefined ? false : mapReactive(disabled, Boolean);
  const triggerOnFocusOnly: ReactiveValue<boolean> =
    triggerOnFocusOnlyProp === undefined ? false : mapReactive(triggerOnFocusOnlyProp, Boolean);
  const forceMount: ReactiveValue<boolean> =
    forceMountProp === undefined ? false : mapReactive(forceMountProp, Boolean);

  const popper = usePopper({
    id: `${id}-popper`,
    anchorRef: triggerRef,
    contentRef,
    placement,
    gutter,
    onCurrentPlacementChange,
    ...popperRest,
  });

  let closeTimeoutId: ReturnType<typeof setTimeout> | undefined;

  const clearWarmUpTimeout = () => {
    if (groupState.warmUpTimeout !== undefined) {
      clearTimeout(groupState.warmUpTimeout);
      groupState.warmUpTimeout = undefined;
    }
    groupState.warmUpOwner = undefined;
  };

  const clearCoolDownTimeout = () => {
    if (groupState.coolDownTimeout !== undefined) {
      clearTimeout(groupState.coolDownTimeout);
      groupState.coolDownTimeout = undefined;
    }
    groupState.coolDownOwner = undefined;
  };

  const clearSkipDelayTimeout = () => {
    if (groupState.skipDelayTimeout !== undefined) {
      clearTimeout(groupState.skipDelayTimeout);
      groupState.skipDelayTimeout = undefined;
    }
    groupState.skipDelayOwner = undefined;
  };

  const ensureTooltipEntry = () => {
    groupState.activeTooltips.set(tooltipInternalKey, hideTooltip);
  };

  const closeOtherTooltips = () => {
    for (const [key, hideFn] of groupState.activeTooltips.entries()) {
      if (key !== tooltipInternalKey) {
        hideFn(true);
        groupState.activeTooltips.delete(key);
      }
    }
  };

  const cancelOpening = () => {
    if (isServer()) return;
    clearWarmUpTimeout();
    groupState.warmedUp = false;
  };

  const cancelClosing = () => {
    if (isServer()) return;
    if (closeTimeoutId !== undefined) {
      clearTimeout(closeTimeoutId);
      closeTimeoutId = undefined;
    }
  };

  const hideTooltip = (immediate = false) => {
    if (isServer()) return;

    if (immediate || closeDelay <= 0) {
      cancelClosing();
      disclosure.close();
    } else if (closeTimeoutId === undefined) {
      closeTimeoutId = setTimeout(() => {
        closeTimeoutId = undefined;
        disclosure.close();
      }, closeDelay);
    }

    clearWarmUpTimeout();

    if (skipDelayDuration >= 0) {
      clearSkipDelayTimeout();
      groupState.skipDelayOwner = tooltipInternalKey;
      groupState.skipDelayTimeout = setTimeout(() => {
        groupState.skipDelayTimeout = undefined;
        groupState.skipDelayOwner = undefined;
      }, skipDelayDuration);
    }

    if (groupState.warmedUp) {
      clearCoolDownTimeout();
      groupState.coolDownOwner = tooltipInternalKey;
      groupState.coolDownTimeout = setTimeout(() => {
        groupState.activeTooltips.delete(tooltipInternalKey);
        groupState.coolDownTimeout = undefined;
        groupState.coolDownOwner = undefined;
        groupState.warmedUp = false;
      }, closeDelay);
    }
  };

  const showTooltip = () => {
    if (isServer() || unwrapValue(isDisabled)) return;

    cancelClosing();
    closeOtherTooltips();
    ensureTooltipEntry();
    groupState.warmedUp = true;
    disclosure.open();

    clearWarmUpTimeout();
    clearCoolDownTimeout();
    clearSkipDelayTimeout();
  };

  const warmupTooltip = () => {
    if (isServer() || unwrapValue(isDisabled)) return;

    closeOtherTooltips();
    ensureTooltipEntry();

    if (!disclosure.isOpen() && groupState.warmUpTimeout === undefined && !groupState.warmedUp) {
      groupState.warmUpOwner = tooltipInternalKey;
      groupState.warmUpTimeout = setTimeout(() => {
        groupState.warmUpTimeout = undefined;
        groupState.warmUpOwner = undefined;
        groupState.warmedUp = true;
        showTooltip();
      }, openDelay);
    } else if (!disclosure.isOpen()) {
      showTooltip();
    }
  };

  const openTooltip = (immediate = false) => {
    if (isServer() || unwrapValue(isDisabled)) return;

    if (!immediate && openDelay > 0 && closeTimeoutId === undefined && groupState.skipDelayTimeout === undefined) {
      warmupTooltip();
    } else {
      showTooltip();
    }
  };

  const isTargetOnTooltip = (target: Node | null): boolean => {
    return contains(triggerRef(), target) || contains(contentRef(), target);
  };

  const getPolygonSafeArea = (currentPlacement: Placement) => {
    const triggerEl = triggerRef();
    const contentEl = contentRef();
    if (!triggerEl || !contentEl) return undefined;
    return getSafePolygon(currentPlacement, triggerEl, contentEl);
  };

  const onHoverOutside = (event: PointerEvent) => {
    const target = event.target instanceof Node ? event.target : null;

    if (isTargetOnTooltip(target)) {
      cancelClosing();
      return;
    }

    if (!ignoreSafeArea) {
      const polygon = getPolygonSafeArea(popper.currentPlacement());
      if (polygon && isPointInPolygon(getEventPoint(event), polygon)) {
        cancelClosing();
        return;
      }
    }

    if (closeTimeoutId !== undefined) {
      return;
    }

    hideTooltip();
  };

  const handleScroll = (event: Event) => {
    const triggerEl = triggerRef();
    if (!triggerEl || !disclosure.isOpen()) return;
    const target = event.target instanceof Node ? event.target : null;
    if (target && contains(target, triggerEl)) {
      hideTooltip(true);
    }
  };

  inClient(() => {
    groupState.mountedTooltips.add(tooltipInternalKey);
    let cleanupOpenListeners: (() => void) | undefined;

    const unbindOpen = disclosure.isOpen.bind((open) => {
      cleanupOpenListeners?.();
      cleanupOpenListeners = undefined;

      if (!open) return;

      const doc = getDocument();
      const win = getOwnerWindow(triggerRef());

      doc.addEventListener("pointermove", onHoverOutside, true);
      win.addEventListener("scroll", handleScroll, { capture: true });

      cleanupOpenListeners = () => {
        doc.removeEventListener("pointermove", onHoverOutside, true);
        win.removeEventListener("scroll", handleScroll, { capture: true });
      };
    });

    if (getComponentScope()) {
      onUnmounted(() => {
        unbindOpen();
        cleanupOpenListeners?.();
        cleanupOpenListeners = undefined;
        cancelClosing();
        groupState.activeTooltips.delete(tooltipInternalKey);
        groupState.mountedTooltips.delete(tooltipInternalKey);

        if (groupState.warmUpOwner === tooltipInternalKey || groupState.mountedTooltips.size === 0) {
          clearWarmUpTimeout();
        }
        if (groupState.coolDownOwner === tooltipInternalKey || groupState.mountedTooltips.size === 0) {
          clearCoolDownTimeout();
          if (groupState.activeTooltips.size === 0) {
            groupState.warmedUp = false;
          }
        }
        if (groupState.skipDelayOwner === tooltipInternalKey || groupState.mountedTooltips.size === 0) {
          clearSkipDelayTimeout();
        }
        if (groupState.mountedTooltips.size === 0) {
          groupState.warmedUp = false;
        }
      });
    }
  });

  return {
    id,
    contentId,
    registerContentId,
    isOpen: disclosure.isOpen,
    dataset: disclosure.dataset,
    isDisabled,
    triggerOnFocusOnly,
    triggerRef,
    contentRef,
    popper,
    forceMount,
    portalTarget,
    openTooltip,
    hideTooltip,
    cancelOpening,
    cancelClosing,
    isTargetOnTooltip,
  };
}
