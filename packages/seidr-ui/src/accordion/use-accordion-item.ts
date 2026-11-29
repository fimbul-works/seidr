import { type CleanupFunction, createValue, type ReactiveValue } from "@fimbul-works/seidr";
import { useCollapsible } from "../collapsible/use-collapsible.js";
import { createDisclosureDataSet } from "../utils/dataset.js";
import { mapReactive } from "../utils/reactive.js";
import type { AccordionItemInstance, AccordionItemOptions, UseAccordionResult } from "./types.js";
import { isUndef } from "@fimbul-works/hvat";

/**
 * Creates an item-level coordinator for an accordion panel.
 */
export function useAccordionItem(accordion: UseAccordionResult, options: AccordionItemOptions): AccordionItemInstance {
  const { value, disabled, forceMount, id: customId } = options;

  const id = customId ?? `${accordion.id}-item-${value}`;
  const defaultTriggerId = `${id}-trigger`;
  const triggerId = createValue<string>(defaultTriggerId, { hydrate: false });

  const registerTriggerId = (newId: string): CleanupFunction => {
    triggerId(newId);
    return () => {
      triggerId(defaultTriggerId);
    };
  };

  const isOpen = accordion.isOpen(value);
  const isDisabled: ReactiveValue<boolean> = isUndef(disabled) ? false : mapReactive(disabled, Boolean);

  const dataset = createDisclosureDataSet(isOpen, isDisabled);

  const collapsibleInstance = useCollapsible({
    open: isOpen,
    disabled: isDisabled,
    forceMount,
    id,
    onOpenChange: (open) => {
      if (open) {
        accordion.expand(value);
      } else {
        accordion.collapse(value);
      }
    },
  });

  const toggle = () => {
    accordion.toggle(value);
  };

  return {
    value,
    isOpen,
    isDisabled,
    triggerId,
    registerTriggerId,
    contentId: collapsibleInstance.contentId,
    dataset,
    collapsibleInstance,
    toggle,
    accordion,
  };
}
