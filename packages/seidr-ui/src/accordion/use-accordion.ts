import { isArr, isUndef } from "@fimbul-works/hvat";
import { type CleanupFunction, inClient, type ReactiveValue, unwrapValue, useId } from "@fimbul-works/seidr";
import { createControlledValue } from "../utils/controlled.js";
import { mapReactive } from "../utils/reactive.js";
import type { UseAccordionOptions, UseAccordionResult } from "./types.js";

interface TriggerEntry {
  key: string;
  el: HTMLElement;
  isDisabled: () => boolean;
}

/**
 * Headless reactive coordinator for a vertically stacked Accordion disclosure collection.
 */
export function useAccordion(options: UseAccordionOptions = {}): UseAccordionResult {
  const {
    value,
    defaultValue,
    onChange,
    multiple = false,
    collapsible = false,
    shouldFocusWrap = true,
    id: customId,
  } = options;

  const id = customId ?? useId("Accordion");

  const controlled = createControlledValue<string[]>({
    value,
    defaultValue: isArr(defaultValue) ? defaultValue : [],
    onChange,
  });

  const exposedValue: ReactiveValue<string[]> = mapReactive(controlled.value, (v) => (isArr(v) ? v : []));

  const getCurrentKeys = (): string[] => {
    const v = controlled.get();
    return isArr(v) ? v : [];
  };

  const setValue = (nextKeys: string[]) => {
    // In single, non-collapsible mode, empty selection is not allowed.
    if (!multiple && !collapsible && nextKeys.length === 0) {
      return;
    }

    const current = getCurrentKeys();
    if (current.length === nextKeys.length && current.every((k, i) => k === nextKeys[i])) {
      return;
    }

    controlled.setValue(nextKeys);
  };

  const isOpen = (key: string): ReactiveValue<boolean> =>
    mapReactive(exposedValue, (keys) => (isArr(keys) ? keys.includes(key) : false));

  const toggle = (key: string) => {
    const current = getCurrentKeys();
    const isCurrentlyOpen = current.includes(key);

    if (multiple) {
      if (isCurrentlyOpen) {
        setValue(current.filter((k) => k !== key));
      } else {
        setValue([...current, key]);
      }
    } else {
      if (isCurrentlyOpen) {
        if (collapsible) {
          setValue([]);
        }
      } else {
        setValue([key]);
      }
    }
  };

  const expand = (key: string) => {
    const current = getCurrentKeys();
    if (current.includes(key)) return;

    if (multiple) {
      setValue([...current, key]);
    } else {
      setValue([key]);
    }
  };

  const collapse = (key: string) => {
    const current = getCurrentKeys();
    if (!current.includes(key)) return;

    if (multiple) {
      setValue(current.filter((k) => k !== key));
    } else if (collapsible) {
      setValue([]);
    }
  };

  // Keyboard navigation & trigger button registry
  const triggers: TriggerEntry[] = [];

  const registerTrigger = (key: string, el: HTMLElement, disabledProp?: ReactiveValue<boolean>): CleanupFunction => {
    const isDisabled = () => {
      if ((el as HTMLButtonElement).disabled) return true;
      if (!isUndef(disabledProp)) {
        return Boolean(unwrapValue(disabledProp));
      }
      return false;
    };

    const entry: TriggerEntry = { key, el, isDisabled };
    triggers.push(entry);

    return () => {
      const idx = triggers.indexOf(entry);
      if (idx !== -1) {
        triggers.splice(idx, 1);
      }
    };
  };

  const handleKeyDown = (e: KeyboardEvent, currentKey: string) => {
    const supportedKeys = ["ArrowDown", "ArrowUp", "Home", "End"];
    if (!supportedKeys.includes(e.key)) {
      return;
    }

    inClient(() => {
      // Filter out detached or disabled triggers and sort them according to DOM position
      const validTriggers = triggers
        .filter((t) => t.el.isConnected && !t.isDisabled())
        .sort((a, b) => {
          if (a.el === b.el) return 0;
          return a.el.compareDocumentPosition(b.el) & a.el.DOCUMENT_POSITION_PRECEDING ? 1 : -1;
        });

      if (validTriggers.length === 0) return;

      const currentIndex = validTriggers.findIndex((t) => t.key === currentKey);
      let targetIndex = currentIndex;

      switch (e.key) {
        case "ArrowDown": {
          e.preventDefault();
          if (currentIndex === -1) {
            targetIndex = 0;
          } else if (shouldFocusWrap) {
            targetIndex = (currentIndex + 1) % validTriggers.length;
          } else {
            targetIndex = Math.min(currentIndex + 1, validTriggers.length - 1);
          }
          break;
        }
        case "ArrowUp": {
          e.preventDefault();
          if (currentIndex === -1) {
            targetIndex = validTriggers.length - 1;
          } else if (shouldFocusWrap) {
            targetIndex = (currentIndex - 1 + validTriggers.length) % validTriggers.length;
          } else {
            targetIndex = Math.max(currentIndex - 1, 0);
          }
          break;
        }
        case "Home": {
          e.preventDefault();
          targetIndex = 0;
          break;
        }
        case "End": {
          e.preventDefault();
          targetIndex = validTriggers.length - 1;
          break;
        }
      }

      validTriggers[targetIndex]?.el.focus();
    });
  };

  return {
    id,
    value: exposedValue,
    multiple,
    collapsible,
    shouldFocusWrap,
    setValue,
    isOpen,
    toggle,
    expand,
    collapse,
    registerTrigger,
    handleKeyDown,
  };
}
