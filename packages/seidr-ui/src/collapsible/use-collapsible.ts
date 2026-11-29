import { type CleanupFunction, createValue, type ReactiveValue, unwrapValue, useId } from "@fimbul-works/seidr";
import { createControlledValue } from "../utils/controlled.js";
import { createDisclosureDataSet } from "../utils/dataset.js";
import { mapReactive } from "../utils/reactive.js";
import type { UseCollapsibleOptions, UseCollapsibleResult } from "./types.js";
import { isUndef } from "@fimbul-works/hvat";

/**
 * Headless hook that provides state management and accessibility coordinates
 * for an interactive disclosure / collapsible widget.
 */
export function useCollapsible(options: UseCollapsibleOptions = {}): UseCollapsibleResult {
  const { open, defaultOpen, onOpenChange, disabled, forceMount, id: providedId } = options;

  const id = providedId ?? useId("Collapsible");
  const defaultContentId = `${id}-content`;
  const contentId = createValue<string>(defaultContentId, { hydrate: false });

  const registerContentId = (newId: string): CleanupFunction => {
    contentId(newId);
    return () => {
      contentId(defaultContentId);
    };
  };

  const isDisabled: ReactiveValue<boolean> = isUndef(disabled) ? false : mapReactive(disabled, Boolean);
  const isBlocked = () => Boolean(unwrapValue(isDisabled));

  const controlled = createControlledValue<boolean>({
    value: open,
    defaultValue: Boolean(defaultOpen),
    onChange: onOpenChange,
    isBlocked,
  });

  const setIsOpen = (next: boolean | ((prev: boolean) => boolean)) => {
    controlled.setValue(next);
  };

  const toggle = () => {
    controlled.setValue((prev) => !prev);
  };

  const openFn = () => {
    controlled.setValue(true);
  };

  const closeFn = () => {
    controlled.setValue(false);
  };

  const dataset = createDisclosureDataSet(controlled.value, isDisabled);

  return {
    isOpen: controlled.value,
    isDisabled,
    forceMount,
    id,
    contentId,
    registerContentId,
    setIsOpen,
    open: openFn,
    close: closeFn,
    toggle,
    dataset,
  };
}
