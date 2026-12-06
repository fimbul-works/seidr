import {
  type CleanupFunction,
  createValue,
  getComponentScope,
  isObservable,
  onUnmounted,
  type ReactiveValue,
  type Value,
} from "@fimbul-works/seidr";
import { useRadioGroup } from "../radio-group/use-radio-group.js";
import type { SegmentedControlOrientation, UseSegmentedControlOptions, UseSegmentedControlResult } from "./types.js";

interface RegisteredSegmentItem {
  el: HTMLElement;
  isDisabled: () => boolean;
}

/**
 * Headless hook providing reactive state, WAI-ARIA coordination, and form control
 * bindings for an accessible SegmentedControl component.
 */
export function useSegmentedControl(options: UseSegmentedControlOptions = {}): UseSegmentedControlResult {
  const orientation: ReactiveValue<SegmentedControlOrientation> = options.orientation ?? "horizontal";

  const radioGroup = useRadioGroup({
    ...options,
    orientation,
  });

  const selectedItemElement: Value<HTMLElement | null> = createValue<HTMLElement | null>(null, { hydrate: false });
  const items = new Map<string, RegisteredSegmentItem>();

  let isUnmounted = false;
  if (getComponentScope()) {
    onUnmounted(() => {
      isUnmounted = true;
    });
  }

  const findFirstAvailableItem = (): [string, RegisteredSegmentItem] | undefined => {
    const available: [string, RegisteredSegmentItem][] = [];
    for (const entry of items.entries()) {
      if (!entry[1].isDisabled()) {
        available.push(entry);
      }
    }
    if (available.length === 0) {
      return undefined;
    }
    available.sort((a, b) => {
      if (a[1].el === b[1].el) return 0;
      return a[1].el.compareDocumentPosition(b[1].el) & a[1].el.DOCUMENT_POSITION_PRECEDING ? 1 : -1;
    });
    return available[0];
  };

  const registerItem = (val: string, el: HTMLElement, isDisabled: () => boolean = () => false): CleanupFunction => {
    items.set(val, { el, isDisabled });

    if (radioGroup.isSelectedValue(val)) {
      selectedItemElement(el);
    }

    return () => {
      const currentEntry = items.get(val);
      if (currentEntry?.el === el) {
        items.delete(val);
      }

      const wasSelected = selectedItemElement() === el || radioGroup.isSelectedValue(val);
      if (selectedItemElement() === el) {
        selectedItemElement(null);
      }

      if (!isUnmounted && wasSelected) {
        const fallback = findFirstAvailableItem();
        if (fallback) {
          const [fallbackVal, fallbackEntry] = fallback;
          radioGroup.setSelectedValue(fallbackVal);
          if (radioGroup.isSelectedValue(fallbackVal)) {
            selectedItemElement(fallbackEntry.el);
          }
        }
      }
    };
  };

  // Keep selected element synchronized when reactive value updates
  if (isObservable(radioGroup.value)) {
    radioGroup.value.watch((currentVal) => {
      const entry = items.get(currentVal);
      selectedItemElement(entry?.el ?? null);
    });
  }

  const setSelectedValue = (newValue: string) => {
    radioGroup.setSelectedValue(newValue);
    const currentVal = radioGroup.selectedValue();
    const entry = items.get(currentVal);
    selectedItemElement(entry?.el ?? null);
  };

  return {
    ...radioGroup,
    orientation,
    setSelectedValue,
    selectedItemElement,
    registerItem,
  };
}
