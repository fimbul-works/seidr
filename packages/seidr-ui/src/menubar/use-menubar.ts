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
  unwrapValue,
  useId,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_MENUBAR } from "../constants.js";
import { useInteractOutside } from "../hooks/use-interact-outside.js";
import { createControlledValue } from "../utils/controlled.js";
import { containsComposed, getEventTarget } from "../utils/dom.js";
import { mapReactive } from "../utils/reactive.js";
import type {
  MenubarFocusTarget,
  MenubarMenuRegistration,
  MenubarOrientation,
  UseMenubarOptions,
  UseMenubarResult,
} from "./types.js";
import { isNullish, isUndef } from "@fimbul-works/hvat";

/**
 * Headless coordinator hook for a Menubar system.
 */
export function useMenubar(options: UseMenubarOptions = {}): UseMenubarResult {
  const id: ReactiveValue<string> = options.id ?? useId("Menubar");
  const dataComponent = options.dataComponent ?? DATA_COMPONENT_MENUBAR;
  const loop: ReactiveValue<boolean> = !isUndef(options.loop) ? mapReactive(options.loop, Boolean) : true;
  const orientation: MenubarOrientation = options.orientation ?? "horizontal";
  const focusOnAlt = options.focusOnAlt ?? false;

  const valueControl = createControlledValue<string | null>({
    value: options.value,
    defaultValue: options.defaultValue ?? null,
    onChange: options.onValueChange,
  });

  const value: ObservableValue<string | null> = isObservable<string | null>(valueControl.value)
    ? valueControl.value
    : createValue<string | null>(valueControl.value, { hydrate: false, readOnly: true });

  const activeTriggerState = createValue<string | null>(valueControl.get(), { hydrate: false });
  const activeTrigger: ObservableValue<string | null> = activeTriggerState;
  const isOpen: DerivedValue<boolean> = value.as((v) => !isNullish(v));

  const rootRef = createRef<HTMLElement>();
  const registrations = new Map<string, MenubarMenuRegistration>();

  const getRegisteredEntries = (): MenubarMenuRegistration[] => {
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

  const getEnabledRegistrations = (): MenubarMenuRegistration[] => {
    return getRegisteredEntries().filter((reg) => !reg.isDisabled());
  };

  const setActiveTrigger = (menuValue: string | null) => {
    if (!isNullish(menuValue)) {
      const reg = registrations.get(menuValue);
      if (reg?.isDisabled()) return;
    }
    activeTriggerState(menuValue);
  };

  const reconcileActiveTrigger = () => {
    const current = activeTriggerState();
    const currentReg = !isNullish(current) ? registrations.get(current) : undefined;
    if (!currentReg || currentReg.isDisabled()) {
      const enabled = getEnabledRegistrations();
      activeTriggerState(enabled.length > 0 ? enabled[0].value : null);
    }
  };

  let lastObservedValue: string | null = valueControl.get();
  value.watch((nextVal) => {
    const prevVal = lastObservedValue;
    lastObservedValue = nextVal;
    if (!isNullish(prevVal) && prevVal !== nextVal) {
      registrations.get(prevVal)?.close();
    }
    if (!isNullish(nextVal)) {
      const reg = registrations.get(nextVal);
      if (!reg?.isDisabled()) {
        activeTriggerState(nextVal);
      }
    }
  });

  const registerMenu = (reg: MenubarMenuRegistration): CleanupFunction => {
    registrations.set(reg.value, reg);
    if (isNullish(activeTriggerState()) && !reg.isDisabled()) {
      activeTriggerState(reg.value);
    }

    return () => {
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

  const openMenu = (menuValue: string, autoFocus: boolean | MenubarFocusTarget = false) => {
    const reg = registrations.get(menuValue);
    if (!reg || reg.isDisabled()) return;

    const prevValue = valueControl.get();
    activeTriggerState(menuValue);
    valueControl.setValue(menuValue);

    const currentValue = valueControl.get();
    if (!isNullish(prevValue) && prevValue !== menuValue && currentValue !== prevValue) {
      lastObservedValue = currentValue;
      registrations.get(prevValue)?.close();
    }

    if (currentValue === menuValue) {
      reg.open(autoFocus);
    }
  };

  const closeMenu = () => {
    const currentVal = valueControl.get();
    if (!isNullish(currentVal)) {
      valueControl.setValue(null);
      const nextVal = valueControl.get();
      if (isNullish(nextVal)) {
        lastObservedValue = null;
        registrations.get(currentVal)?.close();
      }
    }
  };

  const navigateToMenu = (
    targetReg: MenubarMenuRegistration | undefined,
    shouldOpen: boolean,
    autoFocus: boolean | MenubarFocusTarget = false,
  ) => {
    if (!targetReg || targetReg.isDisabled()) return;
    activeTriggerState(targetReg.value);
    targetReg.focusTrigger();

    if (shouldOpen) {
      openMenu(targetReg.value, autoFocus);
    }
  };

  const nextMenu = (shouldOpen: boolean = isOpen(), autoFocus: boolean | MenubarFocusTarget = false) => {
    const enabled = getEnabledRegistrations();
    if (enabled.length === 0) return;

    const currentKey = activeTriggerState() ?? enabled[0].value;
    const currentIndex = enabled.findIndex((r) => r.value === currentKey);

    let nextIndex = currentIndex + 1;
    if (nextIndex >= enabled.length) {
      if (!unwrapValue(loop)) return;
      nextIndex = 0;
    }

    navigateToMenu(enabled[nextIndex], shouldOpen, autoFocus);
  };

  const prevMenu = (shouldOpen: boolean = isOpen(), autoFocus: boolean | MenubarFocusTarget = false) => {
    const enabled = getEnabledRegistrations();
    if (enabled.length === 0) return;

    const currentKey = activeTriggerState() ?? enabled[0].value;
    const currentIndex = enabled.findIndex((r) => r.value === currentKey);

    let prevIndex = currentIndex === -1 ? enabled.length - 1 : currentIndex - 1;
    if (prevIndex < 0) {
      if (!unwrapValue(loop)) return;
      prevIndex = enabled.length - 1;
    }

    navigateToMenu(enabled[prevIndex], shouldOpen, autoFocus);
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

  const handleRootKeyDown = (e: KeyboardEvent) => {
    const eventTarget = getEventTarget(e) ?? (e.target as Node | null);
    if (eventTarget) {
      for (const reg of registrations.values()) {
        if (reg.containsTarget?.(eventTarget) && !containsComposed(reg.getTriggerElement(), eventTarget)) {
          return;
        }
      }
    }

    const isHorizontal = orientation === "horizontal";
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
      if (containsComposed(rootRef(), target)) return true;

      for (const reg of registrations.values()) {
        if (reg.containsTarget?.(target)) return true;
        if (containsComposed(reg.getTriggerElement(), target)) return true;
        if (containsComposed(reg.getContentElement?.(), target)) return true;
      }
      return false;
    },
  });

  // Alt key focus handling
  inClient(() => {
    if (!focusOnAlt) return;

    const handleAltKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Alt" && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
        e.preventDefault();
        e.stopPropagation();
        if (isOpen()) {
          closeMenu();
        } else {
          const current = activeTriggerState();
          const currentReg = !isNullish(current) ? registrations.get(current) : undefined;
          if (currentReg && !currentReg.isDisabled()) {
            currentReg.focusTrigger();
          } else {
            firstMenu();
          }
        }
      }
    };

    window.addEventListener("keydown", handleAltKeyDown);
    if (getComponentScope()) {
      onUnmounted(() => {
        window.removeEventListener("keydown", handleAltKeyDown);
      });
    }
  });

  return {
    id,
    dataComponent,
    value,
    activeTrigger,
    setActiveTrigger,
    reconcileActiveTrigger,
    orientation,
    portal: options.portal,
    portalTarget: options.portalTarget,
    isOpen,
    openMenu,
    closeMenu,
    nextMenu,
    prevMenu,
    firstMenu,
    lastMenu,
    registerMenu,
    handleRootKeyDown,
    rootRef,
  };
}
