import { isArr, isNull, isNullish } from "@fimbul-works/hvat";
import {
  type CleanupFunction,
  createValue,
  inClient,
  isValue,
  type ObservableValue,
  onUnmounted,
  type ReactiveValue,
  unwrapValue,
  useId,
  type Value,
} from "@fimbul-works/seidr";
import { createControlledValue } from "../utils/controlled.js";
import { combineReactive, mapReactive } from "../utils/reactive.js";
import type { UseToggleGroupOptions, UseToggleGroupResult } from "./types.js";

interface ItemEntry {
  value: string;
  el: HTMLElement;
  isItemDisabled: () => boolean;
}

/**
 * Headless reactive coordinator for an accessible WAI-ARIA ToggleGroup (role="group").
 */
export function useToggleGroup(options: UseToggleGroupOptions = {}): UseToggleGroupResult {
  const { id: customId, orientation = "horizontal", disallowEmptySelection = false, loop = true } = options;

  const multiple = Boolean(options.multiple);
  const id = customId ?? useId("ToggleGroup");
  const isDisabled = mapReactive(options.disabled ?? false, Boolean);
  const isGroupDisabled = () => Boolean(unwrapValue(isDisabled));

  let rawValue: string | null | string[] | ObservableValue<string | null> | ObservableValue<string[]>;
  let getSelectedList: () => string[];
  let isSelected: (itemValue: string) => ReactiveValue<boolean>;
  let toggleSelected: (itemValue: string) => boolean;
  let pruneSelectedKeys: (removedKeys: ReadonlySet<string>) => void;

  if (options.multiple) {
    const defaultMultiple: string[] = isArr(options.defaultValue)
      ? options.defaultValue
      : options.defaultValue
        ? [options.defaultValue]
        : [];

    const controlled = createControlledValue<string[]>({
      value: options.value,
      defaultValue: defaultMultiple,
      onChange: options.onChange,
      isBlocked: isGroupDisabled,
    });

    rawValue = controlled.value;
    getSelectedList = () => {
      const current = controlled.get();
      return isArr(current) ? current : [];
    };
    isSelected = (itemValue: string) =>
      mapReactive(controlled.value, (vals) => (isArr(vals) ? vals.includes(itemValue) : false));
    toggleSelected = (itemValue: string) => {
      const current = getSelectedList();
      if (current.includes(itemValue)) {
        if (disallowEmptySelection && current.length <= 1) return false;
        controlled.setValue(current.filter((k) => k !== itemValue));
      } else {
        controlled.setValue([...current, itemValue]);
      }
      return true;
    };
    pruneSelectedKeys = (removedKeys) => {
      const current = getSelectedList();
      const next = current.filter((k) => !removedKeys.has(k));
      if (next.length !== current.length) {
        controlled.setValue(next);
      }
    };
  } else {
    const controlled = createControlledValue<string | null>({
      value: options.value,
      defaultValue: options.defaultValue ?? null,
      onChange: options.onChange,
      isBlocked: isGroupDisabled,
    });

    rawValue = controlled.value;
    getSelectedList = () => {
      const current = controlled.get();
      return !isNull(current) ? [current] : [];
    };
    isSelected = (itemValue: string) => mapReactive(controlled.value, (val) => val === itemValue);
    toggleSelected = (itemValue: string) => {
      const current = controlled.get();
      if (current === itemValue) {
        if (disallowEmptySelection) return false;
        controlled.setValue(null);
      } else {
        controlled.setValue(itemValue);
      }
      return true;
    };
    pruneSelectedKeys = (removedKeys) => {
      const current = controlled.get();
      if (!isNull(current) && removedKeys.has(current)) {
        controlled.setValue(null);
      }
    };
  }

  const initialSelected = getSelectedList();
  const focusedKey: Value<string | null> = createValue<string | null>(initialSelected[0] ?? null, { hydrate: false });

  const items: ItemEntry[] = [];
  let isUnmounted = false;
  const pendingRemovedKeys = new Set<string>();
  let pruneScheduled = false;

  onUnmounted(() => {
    isUnmounted = true;
    pendingRemovedKeys.clear();
  });

  const schedulePrune = (removedKey: string) => {
    pendingRemovedKeys.add(removedKey);
    if (pruneScheduled) return;
    pruneScheduled = true;
    queueMicrotask(() => {
      pruneScheduled = false;
      if (isUnmounted || pendingRemovedKeys.size === 0) {
        pendingRemovedKeys.clear();
        return;
      }
      const stillPresent = new Set(items.map((item) => item.value));
      const genuinelyRemoved = new Set<string>();
      for (const key of pendingRemovedKeys) {
        if (!stillPresent.has(key)) {
          genuinelyRemoved.add(key);
        }
      }
      pendingRemovedKeys.clear();
      if (genuinelyRemoved.size > 0) {
        pruneSelectedKeys(genuinelyRemoved);
      }
    });
  };

  const getItemTabIndex = (
    value: string,
    itemDisabled: ReactiveValue<boolean> = false,
  ): ReactiveValue<number | undefined> => {
    return combineReactive([isDisabled, itemDisabled, rawValue, focusedKey], () => {
      if (isGroupDisabled() || unwrapValue(itemDisabled)) {
        return -1;
      }

      const currentFocused = focusedKey();
      if (!isNull(currentFocused)) {
        return currentFocused === value ? 0 : -1;
      }

      // Fallback: if no focused item, pick first enabled selected item or first enabled item
      const selected = getSelectedList();
      if (selected.length > 0) {
        const firstSelected = selected[0];
        return firstSelected === value ? 0 : -1;
      }

      const firstEnabled = items.find((item) => !item.isItemDisabled());
      if (firstEnabled) {
        return firstEnabled.value === value ? 0 : -1;
      }

      return 0;
    });
  };

  const toggle = (value: string) => {
    if (isGroupDisabled()) return;

    const entry = items.find((item) => item.value === value);
    if (entry?.isItemDisabled()) return;

    if (toggleSelected(value)) {
      focusedKey(value);
    }
  };

  const registerItem = (
    value: string,
    el: HTMLElement,
    itemDisabled: ReactiveValue<boolean> = false,
  ): CleanupFunction => {
    const isItemDisabled = () => isGroupDisabled() || Boolean(unwrapValue(itemDisabled));
    const entry: ItemEntry = { value, el, isItemDisabled };
    items.push(entry);

    // If the currently focused item is disabled, move focusability to another enabled item
    if (focusedKey() === value && isItemDisabled()) {
      const nextEnabled = items.find((item) => !item.isItemDisabled());
      focusedKey(nextEnabled ? nextEnabled.value : null);
    } else if (isNullish(focusedKey()) && !isItemDisabled()) {
      // If no focused key was set, set to first registered enabled item
      focusedKey(value);
    }

    const unwatchDisabled = isValue(itemDisabled)
      ? itemDisabled.watch((disabled) => {
          if (disabled && focusedKey() === value) {
            const nextEnabled = items.find((item) => !item.isItemDisabled());
            focusedKey(nextEnabled ? nextEnabled.value : null);
          } else if (!disabled && !isGroupDisabled() && isNullish(focusedKey())) {
            focusedKey(value);
          }
        })
      : undefined;

    return () => {
      unwatchDisabled?.();
      const idx = items.indexOf(entry);
      if (idx !== -1) {
        items.splice(idx, 1);
      }
      if (focusedKey() === value) {
        const nextEnabled = items.find((item) => !item.isItemDisabled());
        focusedKey(nextEnabled ? nextEnabled.value : null);
      }
      if (!isUnmounted) {
        schedulePrune(value);
      }
    };
  };

  const handleItemKeyDown = (e: KeyboardEvent, currentKey: string) => {
    const isHorizontal = unwrapValue(orientation) === "horizontal";
    const nextKey = isHorizontal ? "ArrowRight" : "ArrowDown";
    const prevKey = isHorizontal ? "ArrowLeft" : "ArrowUp";

    if (
      e.key !== nextKey &&
      e.key !== prevKey &&
      e.key !== "Home" &&
      e.key !== "End" &&
      e.key !== "Enter" &&
      e.key !== " "
    ) {
      return;
    }

    inClient(() => {
      // Space or Enter toggles the focused item
      if (e.key === "Enter" || e.key === " ") {
        if (isGroupDisabled()) return;
        const entry = items.find((item) => item.value === currentKey);
        if (entry?.isItemDisabled()) return;
        e.preventDefault();
        toggle(currentKey);
        return;
      }

      // Filter and sort items according to document order
      const validItems = items
        .filter((item) => item.el.isConnected && !item.isItemDisabled())
        .sort((a, b) => {
          if (a.el === b.el) return 0;
          return a.el.compareDocumentPosition(b.el) & a.el.DOCUMENT_POSITION_PRECEDING ? 1 : -1;
        });

      if (validItems.length === 0) return;

      const currentIndex = validItems.findIndex((item) => item.value === currentKey);
      let targetIndex = currentIndex;

      if (e.key === nextKey) {
        e.preventDefault();
        if (currentIndex === -1) {
          targetIndex = 0;
        } else if (loop) {
          targetIndex = (currentIndex + 1) % validItems.length;
        } else {
          targetIndex = Math.min(currentIndex + 1, validItems.length - 1);
        }
      } else if (e.key === prevKey) {
        e.preventDefault();
        if (currentIndex === -1) {
          targetIndex = validItems.length - 1;
        } else if (loop) {
          targetIndex = (currentIndex - 1 + validItems.length) % validItems.length;
        } else {
          targetIndex = Math.max(currentIndex - 1, 0);
        }
      } else if (e.key === "Home") {
        e.preventDefault();
        targetIndex = 0;
      } else if (e.key === "End") {
        e.preventDefault();
        targetIndex = validItems.length - 1;
      }

      const targetEntry = validItems[targetIndex];
      if (!targetEntry) return;

      targetEntry.el.focus();
      focusedKey(targetEntry.value);
    });
  };

  const exposedValue: ReactiveValue<string | null | string[]> = rawValue as ReactiveValue<string | null | string[]>;

  return {
    id,
    orientation,
    multiple,
    isDisabled,
    value: exposedValue,
    isSelected,
    getItemTabIndex,
    toggle,
    focusedKey,
    handleItemKeyDown,
    registerItem,
  };
}
