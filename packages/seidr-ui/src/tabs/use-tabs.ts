import { isUndef } from "@fimbul-works/hvat";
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
import { mapReactive, toDataAttr } from "../utils/reactive.js";
import type { TabsDataSet, UseTabsOptions, UseTabsResult } from "./types.js";

interface TriggerEntry {
  key: string;
  el: HTMLElement;
  isDisabled: () => boolean;
}

/**
 * Headless reactive coordinator for an accessible WAI-ARIA Tabs collection.
 */
export function useTabs(options: UseTabsOptions = {}): UseTabsResult {
  const { id: customId, orientation = "horizontal", activationMode = "automatic", shouldFocusWrap = true } = options;

  const id = customId ?? useId("Tabs");
  const isDisabled = mapReactive(options.disabled ?? false, Boolean);

  let suppressOnChange = false;
  const valueControl = createControlledValue<string>({
    value: options.value,
    defaultValue: options.defaultValue ?? "",
    onChange: (next) => {
      if (!suppressOnChange) {
        options.onChange?.(next);
      }
    },
    isBlocked: () => Boolean(unwrapValue(isDisabled)),
  });

  const focusedKey: Value<string> = createValue(valueControl.get(), { hydrate: false });
  const selectedTabElement: Value<HTMLElement | null> = createValue<HTMLElement | null>(null, { hydrate: false });

  const triggers: TriggerEntry[] = [];

  let isDestroyed = false;
  onUnmounted(() => (isDestroyed = true));

  let awaitingReplacement = false;
  let hasRemovedActiveToEmpty = false;

  const getOrderedTriggers = (): TriggerEntry[] => {
    const connected = triggers.filter((t) => t.el.isConnected);
    if (connected.length > 0) {
      return connected.sort((a, b) => {
        if (a.el === b.el) return 0;
        return a.el.compareDocumentPosition(b.el) & a.el.DOCUMENT_POSITION_PRECEDING ? 1 : -1;
      });
    }
    return [...triggers];
  };

  const getFirstSelectableTrigger = (): TriggerEntry | undefined => getOrderedTriggers().find((t) => !t.isDisabled());

  // Keep focusedKey and selectedTabElement in sync when active tab changes (including controlled updates)
  if (isValue(valueControl.value)) {
    valueControl.value.watch((nextKey) => {
      focusedKey(nextKey);
      const entry = triggers.find((t) => t.key === nextKey);
      selectedTabElement(entry?.el ?? null);
    });
  }

  const isSelected = (key: string): ReactiveValue<boolean> => {
    return mapReactive(valueControl.value, (current) => current === key);
  };

  const setSelectedValue = (nextKey: string) => {
    if (unwrapValue(isDisabled)) return;

    const entry = triggers.find((t) => t.key === nextKey);
    if (entry?.isDisabled()) return;

    valueControl.setValue(nextKey);
  };

  const generateTriggerId = (key: string) => `${id}-trigger-${key}`;
  const generateContentId = (key: string) => `${id}-content-${key}`;

  const triggerIds = new Map<string, Value<string>>();
  const contentIds = new Map<string, Value<string>>();

  const getTriggerId = (key: string): ObservableValue<string> => {
    let val = triggerIds.get(key);
    if (!val) {
      val = createValue(generateTriggerId(key), { hydrate: false });
      triggerIds.set(key, val);
    }
    return val;
  };

  const getContentId = (key: string): ObservableValue<string> => {
    let val = contentIds.get(key);
    if (!val) {
      val = createValue(generateContentId(key), { hydrate: false });
      contentIds.set(key, val);
    }
    return val;
  };

  const syncCustomId = (
    map: Map<string, Value<string>>,
    getId: (k: string) => ObservableValue<string>,
    defaultFactory: (k: string) => string,
    key: string,
    customId?: ReactiveValue<string>,
  ): CleanupFunction => {
    if (isUndef(customId)) {
      return () => {};
    }
    getId(key);
    const target = map.get(key)!;
    if (isValue(customId)) {
      const unbind = customId.bind((nextId) => target(nextId));
      return () => {
        unbind();
        target(defaultFactory(key));
      };
    }
    target(customId);
    return () => {
      target(defaultFactory(key));
    };
  };

  const registerContentId = (key: string, customContentId?: ReactiveValue<string>): CleanupFunction => {
    return syncCustomId(contentIds, getContentId, generateContentId, key, customContentId);
  };

  const registerTrigger = (
    key: string,
    el: HTMLElement,
    disabledProp?: ReactiveValue<boolean>,
    customTriggerId?: ReactiveValue<string>,
  ): CleanupFunction => {
    const isItemDisabled = () => {
      if (unwrapValue(isDisabled)) return true;
      if ((el as HTMLButtonElement).disabled) return true;
      if (!isUndef(disabledProp)) {
        return Boolean(unwrapValue(disabledProp));
      }
      return false;
    };

    const entry: TriggerEntry = { key, el, isDisabled: isItemDisabled };
    triggers.push(entry);

    const cleanupId = syncCustomId(triggerIds, getTriggerId, generateTriggerId, key, customTriggerId);

    const currentValue = valueControl.get();
    if (currentValue === key) {
      hasRemovedActiveToEmpty = false;
      selectedTabElement(el);
      if (!focusedKey()) {
        focusedKey(key);
      }
    } else if (!currentValue && !isItemDisabled() && !awaitingReplacement) {
      if (isUndef(options.value)) {
        const shouldSuppress = !hasRemovedActiveToEmpty;
        hasRemovedActiveToEmpty = false;
        suppressOnChange = shouldSuppress;
        try {
          valueControl.reset(key);
        } finally {
          suppressOnChange = false;
        }
        focusedKey(key);
        selectedTabElement(el);
      } else if (!focusedKey()) {
        focusedKey(key);
      }
    }

    return () => {
      cleanupId();
      const idx = triggers.indexOf(entry);
      if (idx !== -1) {
        triggers.splice(idx, 1);
      }

      const wasSelectedElement = selectedTabElement() === el;
      const wasSelectedKey = valueControl.get() === key;
      const wasFocusedKey = focusedKey() === key;

      if (wasSelectedElement) {
        selectedTabElement(null);
      }

      if (isDestroyed) {
        return;
      }

      const fallback = getFirstSelectableTrigger();

      if (wasSelectedKey) {
        if (fallback) {
          hasRemovedActiveToEmpty = false;
          // Uncontrolled: activates fallback, updates focusedKey + selectedTabElement via watch, and calls onChange.
          // Controlled: leaves caller Value untouched and notifies onChange(fallback.key).
          valueControl.reset(fallback.key);
          if (!isUndef(options.value) && wasFocusedKey && focusedKey() === key) {
            focusedKey(fallback.key);
          }
        } else {
          // All selectable triggers are currently gone (either emptied or being batch-replaced by List.update).
          hasRemovedActiveToEmpty = true;
          if (isUndef(options.value)) {
            suppressOnChange = true;
            try {
              valueControl.reset("");
            } finally {
              suppressOnChange = false;
            }
          }
          if (wasFocusedKey) {
            focusedKey("");
          }

          if (!awaitingReplacement) {
            awaitingReplacement = true;
            queueMicrotask(() => {
              if (isDestroyed || !awaitingReplacement) return;
              awaitingReplacement = false;
              if (valueControl.get()) return;
              const next = getFirstSelectableTrigger();
              if (next) {
                hasRemovedActiveToEmpty = false;
                valueControl.reset(next.key);
                if (!isUndef(options.value) && !focusedKey()) {
                  focusedKey(next.key);
                }
              }
            });
          }
        }
      } else if (wasFocusedKey) {
        focusedKey(fallback?.key ?? "");
      }
    };
  };

  const handleKeyDown = (e: KeyboardEvent, currentKey: string) => {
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
      if (e.key === "Enter" || e.key === " ") {
        if (unwrapValue(isDisabled)) return;
        const entry = triggers.find((t) => t.key === currentKey);
        if (entry?.isDisabled()) return;
        e.preventDefault();
        setSelectedValue(currentKey);
        return;
      }

      // Filter to connected and enabled triggers sorted by document layout order
      const validTriggers = getOrderedTriggers().filter((t) => t.el.isConnected && !t.isDisabled());

      if (validTriggers.length === 0) return;

      const currentIndex = validTriggers.findIndex((t) => t.key === currentKey);
      let targetIndex = currentIndex;

      if (e.key === nextKey) {
        e.preventDefault();
        if (currentIndex === -1) {
          targetIndex = 0;
        } else if (shouldFocusWrap) {
          targetIndex = (currentIndex + 1) % validTriggers.length;
        } else {
          targetIndex = Math.min(currentIndex + 1, validTriggers.length - 1);
        }
      } else if (e.key === prevKey) {
        e.preventDefault();
        if (currentIndex === -1) {
          targetIndex = validTriggers.length - 1;
        } else if (shouldFocusWrap) {
          targetIndex = (currentIndex - 1 + validTriggers.length) % validTriggers.length;
        } else {
          targetIndex = Math.max(currentIndex - 1, 0);
        }
      } else if (e.key === "Home") {
        e.preventDefault();
        targetIndex = 0;
      } else if (e.key === "End") {
        e.preventDefault();
        targetIndex = validTriggers.length - 1;
      }

      const targetEntry = validTriggers[targetIndex];
      if (!targetEntry) return;

      targetEntry.el.focus();
      focusedKey(targetEntry.key);

      if (activationMode === "automatic") {
        setSelectedValue(targetEntry.key);
      }
    });
  };

  const dataset: TabsDataSet = {
    dataOrientation: orientation,
    dataDisabled: toDataAttr(isDisabled),
  };

  return {
    id,
    value: valueControl.value,
    selectedValue: valueControl.get,
    setSelectedValue,
    orientation,
    activationMode,
    isDisabled,
    shouldFocusWrap,
    isSelected,
    focusedKey,
    generateTriggerId,
    generateContentId,
    getTriggerId,
    getContentId,
    registerContentId,
    registerTrigger,
    selectedTabElement,
    handleKeyDown,
    dataset,
  };
}
