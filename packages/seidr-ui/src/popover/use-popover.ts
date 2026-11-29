import { isFn, isUndef } from "@fimbul-works/hvat";
import {
  type CleanupFunction,
  createRef,
  createValue,
  isObservable,
  mergeValues,
  type Observable,
  type ObservableValue,
  type ReactiveValue,
  unwrapValue,
  useId,
  type Value,
} from "@fimbul-works/seidr";
import { usePopper } from "../popper/use-popper.js";
import { createDisclosureState } from "../utils/disclosure.js";
import { mapReactive } from "../utils/reactive.js";
import type { UsePopoverOptions, UsePopoverResult } from "./types.js";

const createSlotIdRegistrar =
  (target: Value<string | undefined>) =>
  (newId: ReactiveValue<string> | ObservableValue<string | undefined>): CleanupFunction => {
    if (isObservable<string | undefined>(newId)) {
      const unbind = newId.bind((val) => {
        target(val);
      });
      return () => {
        unbind();
        target(undefined);
      };
    }
    target(newId);
    return () => {
      if (target() === newId) {
        target(undefined);
      }
    };
  };

/**
 * Headless reactive coordinator for Popover components.
 */
export function usePopover(options: UsePopoverOptions = {}): UsePopoverResult {
  const {
    id: customId,
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    modal = false,
    preventScroll: userPreventScroll,
    forceMount: forceMountProp = false,
    portal: _portal,
    portalTarget,
    anchorRef: userAnchorRef,
    placement = "bottom",
    gutter = 8,
    ...popperRest
  } = options;

  const id: ReactiveValue<string> = customId ?? useId("Popover");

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
  const anchorRef = createRef<HTMLElement>();
  const contentRef = createRef<HTMLElement>();

  const isModal: ReactiveValue<boolean> = mapReactive(modal, Boolean);
  const preventScroll: ReactiveValue<boolean> = !isUndef(userPreventScroll)
    ? mapReactive(userPreventScroll, Boolean)
    : isModal;
  const forceMount: ReactiveValue<boolean> = mapReactive(forceMountProp, Boolean);

  const anchorParents: Observable[] = [anchorRef, triggerRef];
  if (isObservable(userAnchorRef)) {
    anchorParents.push(userAnchorRef);
  }

  const resolvedAnchorRef: ObservableValue<HTMLElement | null> = mergeValues(
    () => {
      if (isObservable<HTMLElement | null | undefined>(userAnchorRef)) {
        const el = userAnchorRef();
        if (el) return el;
      } else if (isFn(userAnchorRef)) {
        const el = userAnchorRef();
        if (el) return el;
      }
      return anchorRef() ?? triggerRef() ?? null;
    },
    { parents: anchorParents },
  );

  const popper = usePopper({
    id: `${unwrapValue(id)}-popper`,
    anchorRef: resolvedAnchorRef,
    contentRef,
    placement,
    gutter,
    ...popperRest,
  });

  return {
    id,
    contentId,
    titleId,
    descriptionId,
    registerContentId,
    registerTitleId,
    registerDescriptionId,
    isOpen: disclosure.isOpen,
    setIsOpen: disclosure.setIsOpen,
    dataset: disclosure.dataset,
    isModal,
    preventScroll,
    triggerRef,
    anchorRef,
    contentRef,
    popper,
    forceMount,
    portalTarget,
    open: disclosure.open,
    close: disclosure.close,
    toggle: disclosure.toggle,
  };
}
