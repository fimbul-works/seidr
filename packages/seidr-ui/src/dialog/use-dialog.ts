import { isUndef } from "@fimbul-works/hvat";
import { createRef, createValue, type ReactiveValue, useId } from "@fimbul-works/seidr";
import { createDisclosureState } from "../utils/disclosure.js";
import { mapReactive } from "../utils/reactive.js";
import { createSlotIdRegistrar } from "../utils/slot-id.js";
import type { UseDialogProps, UseDialogResult } from "./types.js";

/**
 * Headless reactive coordinator for Dialog components.
 */
export function useDialog(props: UseDialogProps = {}): UseDialogResult {
  const {
    id: customId,
    defaultOpen = false,
    open: openProp,
    onOpenChange,
    isModal: isModalProp = true,
    closeOnOutsideClick: closeOnOutsideClickProp = true,
    closeOnEscapeKeyDown: closeOnEscapeKeyDownProp = true,
    preventScroll: preventScrollProp,
    portal = true,
    portalTarget,
  } = props;

  const id: ReactiveValue<string> = customId ?? useId("Dialog");

  const disclosure = createDisclosureState({
    open: openProp,
    defaultOpen,
    onOpenChange,
  });

  const contentId = createValue<string | undefined>(undefined, { hydrate: false });
  const titleId = createValue<string | undefined>(undefined, { hydrate: false });
  const descriptionId = createValue<string | undefined>(undefined, { hydrate: false });

  const registerContentId = createSlotIdRegistrar(contentId);
  const registerTitleId = createSlotIdRegistrar(titleId);
  const registerDescriptionId = createSlotIdRegistrar(descriptionId);

  const triggerRef = createRef<HTMLElement>();
  const overlayRef = createRef<HTMLElement>();
  const contentRef = createRef<HTMLElement>();

  const isModal: ReactiveValue<boolean> = mapReactive(isModalProp, Boolean);
  const closeOnOutsideClick: ReactiveValue<boolean> = mapReactive(closeOnOutsideClickProp, Boolean);
  const closeOnEscapeKeyDown: ReactiveValue<boolean> = mapReactive(closeOnEscapeKeyDownProp, Boolean);
  const preventScroll: ReactiveValue<boolean> = !isUndef(preventScrollProp)
    ? mapReactive(preventScrollProp, Boolean)
    : isModal;

  return {
    id,
    isOpen: disclosure.isOpen,
    setIsOpen: disclosure.setIsOpen,
    dataset: disclosure.dataset,
    isModal,
    closeOnOutsideClick,
    closeOnEscapeKeyDown,
    preventScroll,
    portal,
    portalTarget,
    contentId,
    titleId,
    descriptionId,
    registerContentId,
    registerTitleId,
    registerDescriptionId,
    triggerRef,
    overlayRef,
    contentRef,
    open: disclosure.open,
    close: disclosure.close,
    toggle: disclosure.toggle,
  };
}
