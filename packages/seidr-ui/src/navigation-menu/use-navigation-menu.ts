import {
  type CleanupFunction,
  createRef,
  createValue,
  type DerivedValue,
  getComponentScope,
  inClient,
  isObservable,
  type ObservableValue,
  onUnmounted,
  type ReactiveValue,
  SeidrError,
  unwrapValue,
  useId,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_NAVIGATION_MENU } from "../constants.js";
import { useInteractOutside } from "../hooks/use-interact-outside.js";
import { createControlledValue } from "../utils/controlled.js";
import { contains } from "../utils/dom.js";
import type {
  NavigationMenuOrientation,
  NavigationMenuRegistration,
  UseNavigationMenuOptions,
  UseNavigationMenuResult,
} from "./types.js";
import { isNullish, isUndef } from "@fimbul-works/hvat";

/**
 * Headless coordinator hook for a NavigationMenu system.
 */
export function useNavigationMenu(options: UseNavigationMenuOptions = {}): UseNavigationMenuResult {
  if (!getComponentScope()) {
    throw new SeidrError("useNavigationMenu must be called inside a component scope");
  }

  const id: ReactiveValue<string> = options.id ?? useId("NavMenu");
  const dataComponent = options.dataComponent ?? DATA_COMPONENT_NAVIGATION_MENU;
  const delayDuration = options.delayDuration ?? 200;
  const skipDelayDuration = options.skipDelayDuration ?? 300;
  const loop: ReactiveValue<boolean> = options.loop ?? true;
  const orientation: ReactiveValue<NavigationMenuOrientation> = options.orientation ?? "horizontal";

  const valueControl = createControlledValue<string | null>({
    value: options.value,
    defaultValue: options.defaultValue ?? null,
    onChange: options.onValueChange,
  });

  const value: ObservableValue<string | null> = isObservable<string | null>(valueControl.value)
    ? valueControl.value
    : createValue<string | null>(valueControl.value, { hydrate: false, readOnly: true });

  const activeTriggerState = createValue<string | null>(valueControl.get(), { hydrate: false });
  const setActiveTrigger = (next: string | null) => {
    activeTriggerState(next);
  };

  value.watch((next) => {
    if (!isNullish(next)) {
      activeTriggerState(next);
    }
  });

  const isOpen: DerivedValue<boolean> = value.as((v) => !isNullish(v));

  const rootRef = createRef<HTMLElement>();
  const viewportRef = createRef<HTMLElement>();
  const registrations = new Map<string, NavigationMenuRegistration>();

  let hoverTimerId: ReturnType<typeof setTimeout> | undefined;
  let leaveTimerId: ReturnType<typeof setTimeout> | undefined;

  const cancelTimers = () => {
    if (!isUndef(hoverTimerId)) {
      clearTimeout(hoverTimerId);
      hoverTimerId = undefined;
    }
    if (!isUndef(leaveTimerId)) {
      clearTimeout(leaveTimerId);
      leaveTimerId = undefined;
    }
  };

  onUnmounted(cancelTimers);

  const getRegisteredEntries = (): NavigationMenuRegistration[] => {
    const entries = Array.from(registrations.values());
    entries.sort((a, b) => {
      const elA = a.getTriggerElement();
      const elB = b.getTriggerElement();
      if (!elA || !elB || elA === elB) return 0;
      const pos = elA.compareDocumentPosition(elB);
      if (pos & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
      if (pos & Node.DOCUMENT_POSITION_PRECEDING) return 1;
      return 0;
    });
    return entries;
  };

  const getEnabledRegistrations = (): NavigationMenuRegistration[] => {
    return getRegisteredEntries().filter((reg) => !reg.isDisabled());
  };

  const registerMenu = (reg: NavigationMenuRegistration): CleanupFunction => {
    registrations.set(reg.value, reg);
    if (isNullish(activeTriggerState()) && !reg.isDisabled()) {
      activeTriggerState(reg.value);
    }

    return () => {
      if (registrations.get(reg.value) !== reg) {
        return;
      }
      registrations.delete(reg.value);
      if (activeTriggerState() === reg.value) {
        const remaining = getEnabledRegistrations();
        activeTriggerState(remaining.length > 0 ? remaining[0].value : null);
      }
      if (valueControl.get() === reg.value) {
        valueControl.setValue(null);
      }
    };
  };

  const openMenu = (menuValue: string, autoFocusFirst: boolean | "first" | "last" = false) => {
    cancelTimers();
    const reg = registrations.get(menuValue);
    if (!reg || reg.isDisabled()) return;

    activeTriggerState(menuValue);
    valueControl.setValue(menuValue);
    reg.open(autoFocusFirst);
  };

  const closeMenu = () => {
    cancelTimers();
    const currentVal = valueControl.get();
    if (!isNullish(currentVal)) {
      const reg = registrations.get(currentVal);
      valueControl.setValue(null);
      reg?.close();
    }
  };

  const startHoverTimer = (menuValue: string) => {
    cancelTimers();
    const reg = registrations.get(menuValue);
    if (!reg || reg.isDisabled()) return;

    // Grace period / skip delay: if already open, switch immediately without waiting delayDuration
    if (isOpen()) {
      openMenu(menuValue);
      return;
    }

    inClient(() => {
      hoverTimerId = setTimeout(() => {
        hoverTimerId = undefined;
        openMenu(menuValue);
      }, delayDuration);
    });
  };

  const startLeaveTimer = () => {
    cancelTimers();
    inClient(() => {
      leaveTimerId = setTimeout(() => {
        leaveTimerId = undefined;
        closeMenu();
      }, skipDelayDuration);
    });
  };

  const navigateToMenu = (targetReg: NavigationMenuRegistration | undefined, shouldOpen: boolean) => {
    if (!targetReg) return;
    activeTriggerState(targetReg.value);
    targetReg.focusTrigger();

    if (shouldOpen) {
      openMenu(targetReg.value);
    }
  };

  const nextMenu = (shouldOpen: boolean = isOpen()) => {
    const enabled = getEnabledRegistrations();
    if (enabled.length === 0) return;

    const currentKey = activeTriggerState() ?? enabled[0].value;
    const currentIndex = enabled.findIndex((r) => r.value === currentKey);

    let nextIndex = currentIndex + 1;
    if (nextIndex >= enabled.length) {
      if (!unwrapValue(loop)) return;
      nextIndex = 0;
    }

    navigateToMenu(enabled[nextIndex], shouldOpen);
  };

  const prevMenu = (shouldOpen: boolean = isOpen()) => {
    const enabled = getEnabledRegistrations();
    if (enabled.length === 0) return;

    const currentKey = activeTriggerState() ?? enabled[0].value;
    const currentIndex = enabled.findIndex((r) => r.value === currentKey);

    let prevIndex = currentIndex - 1;
    if (prevIndex < 0) {
      if (!unwrapValue(loop)) return;
      prevIndex = enabled.length - 1;
    }

    navigateToMenu(enabled[prevIndex], shouldOpen);
  };

  const firstMenu = () => {
    const enabled = getEnabledRegistrations();
    if (enabled.length > 0) {
      navigateToMenu(enabled[0], isOpen());
    }
  };

  const lastMenu = () => {
    const enabled = getEnabledRegistrations();
    if (enabled.length > 0) {
      navigateToMenu(enabled[enabled.length - 1], isOpen());
    }
  };

  const handleListKeyDown = (e: KeyboardEvent) => {
    const isHorizontal = unwrapValue(orientation) === "horizontal";
    const nextKey = isHorizontal ? "ArrowRight" : "ArrowDown";
    const prevKey = isHorizontal ? "ArrowLeft" : "ArrowUp";

    switch (e.key) {
      case nextKey:
        e.preventDefault();
        e.stopPropagation();
        nextMenu(isOpen());
        break;
      case prevKey:
        e.preventDefault();
        e.stopPropagation();
        prevMenu(isOpen());
        break;
      case "Home":
        e.preventDefault();
        e.stopPropagation();
        firstMenu();
        break;
      case "End":
        e.preventDefault();
        e.stopPropagation();
        lastMenu();
        break;
      case "Escape":
        if (isOpen()) {
          e.preventDefault();
          e.stopPropagation();
          const currentKey = valueControl.get();
          closeMenu();
          if (!isNullish(currentKey)) {
            registrations.get(currentKey)?.focusTrigger();
          }
        }
        break;
    }
  };

  // Outside click dismissal
  useInteractOutside(rootRef, {
    isDisabled: isOpen.as((open) => !open),
    onInteractOutside: () => {
      if (isOpen()) {
        closeMenu();
      }
    },
    shouldExcludeElement: (target) => {
      if (!target) return false;
      if (contains(rootRef(), target)) return true;
      if (contains(viewportRef(), target)) return true;

      for (const reg of registrations.values()) {
        if (reg.containsTarget?.(target)) return true;
        if (contains(reg.getTriggerElement(), target)) return true;
        if (contains(reg.getContentElement?.(), target)) return true;
      }
      return false;
    },
  });

  return {
    id,
    dataComponent,
    value,
    activeTrigger: activeTriggerState,
    setActiveTrigger,
    orientation,
    portalTarget: options.portalTarget,
    isOpen,
    delayDuration,
    skipDelayDuration,
    openMenu,
    closeMenu,
    nextMenu,
    prevMenu,
    firstMenu,
    lastMenu,
    startHoverTimer,
    startLeaveTimer,
    cancelTimers,
    registerMenu,
    handleListKeyDown,
    rootRef,
    viewportRef,
  };
}
