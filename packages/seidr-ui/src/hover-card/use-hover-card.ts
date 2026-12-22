import { isUndef } from "@fimbul-works/hvat";
import { createRef, getDocument, inClient, isValue, onUnmounted, unwrapValue, useId } from "@fimbul-works/seidr";
import { getEventPoint, getSafePolygon, isPointInPolygon } from "../popper/polygon.js";
import type { Placement } from "../popper/types.js";
import { usePopper } from "../popper/use-popper.js";
import { createDisclosureState } from "../utils/disclosure.js";
import { containsComposed, getEventTarget } from "../utils/dom.js";
import type { UseHoverCardOptions, UseHoverCardResult } from "./types.js";

/**
 * Headless reactive coordinator for a HoverCard component.
 */
export function useHoverCard(options: UseHoverCardOptions = {}): UseHoverCardResult {
  const {
    id: customId,
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    openDelay = 700,
    closeDelay = 300,
    ignoreSafeArea = false,
    forceMount,
    portalTarget,
    placement = "bottom",
    gutter = 8,
    onCurrentPlacementChange,
    ...popperRest
  } = options;

  const id = customId ?? useId("HoverCard");

  const triggerRef = createRef<HTMLElement>();
  const contentRef = createRef<HTMLElement>();

  const disclosure = createDisclosureState({
    open: openProp,
    defaultOpen,
    onOpenChange,
  });

  const popper = usePopper({
    id: `${id}-popper`,
    anchorRef: triggerRef,
    contentRef,
    placement,
    gutter,
    onCurrentPlacementChange,
    ...popperRest,
  });

  let openTimeoutId: ReturnType<typeof setTimeout> | undefined;
  let closeTimeoutId: ReturnType<typeof setTimeout> | undefined;

  const cancelOpening = () => {
    inClient(() => {
      if (!isUndef(openTimeoutId)) {
        clearTimeout(openTimeoutId);
        openTimeoutId = undefined;
      }
    });
  };

  const cancelClosing = () => {
    inClient(() => {
      if (!isUndef(closeTimeoutId)) {
        clearTimeout(closeTimeoutId);
        closeTimeoutId = undefined;
      }
    });
  };

  const open = () => {
    cancelOpening();
    cancelClosing();
    disclosure.open();
  };

  const close = () => {
    cancelOpening();
    cancelClosing();
    disclosure.close();
  };

  const openWithDelay = () => {
    inClient(() => {
      cancelOpening();
      if (openDelay <= 0) {
        disclosure.open();
        return;
      }
      openTimeoutId = setTimeout(() => {
        openTimeoutId = undefined;
        disclosure.open();
      }, openDelay);
    });
  };

  const closeWithDelay = () => {
    inClient(() => {
      cancelClosing();
      if (closeDelay <= 0) {
        disclosure.close();
        return;
      }
      closeTimeoutId = setTimeout(() => {
        closeTimeoutId = undefined;
        disclosure.close();
      }, closeDelay);
    });
  };

  const isTargetOnHoverCard = (target: Node | null): boolean => {
    return containsComposed(triggerRef(), target) || containsComposed(contentRef(), target);
  };

  const getPolygonSafeArea = (currentPlacement: Placement) => {
    const triggerEl = triggerRef();
    const contentEl = contentRef();
    if (!triggerEl || !contentEl) return undefined;
    return getSafePolygon(currentPlacement, triggerEl, contentEl);
  };

  const onHoverOutside = (event: PointerEvent) => {
    const target = getEventTarget(event) ?? (event.target instanceof Node ? event.target : null);

    if (isTargetOnHoverCard(target)) {
      cancelClosing();
      return;
    }

    if (!ignoreSafeArea) {
      const polygon = getPolygonSafeArea(popper.currentPlacement());
      if (polygon && isPointInPolygon(getEventPoint(event), polygon)) {
        cancelClosing();
        return;
      }
    }

    if (!isUndef(closeTimeoutId)) {
      return;
    }

    closeWithDelay();
  };

  inClient(() => {
    let cleanupOpenListeners: (() => void) | undefined;

    const syncOpenListeners = (isOpen: boolean) => {
      cleanupOpenListeners?.();
      cleanupOpenListeners = undefined;

      if (!isOpen) return;

      const doc = getDocument();
      doc.addEventListener("pointermove", onHoverOutside, true);

      cleanupOpenListeners = () => {
        doc.removeEventListener("pointermove", onHoverOutside, true);
      };
    };

    if (isValue(disclosure.isOpen)) {
      disclosure.isOpen.bind(syncOpenListeners);
    } else {
      syncOpenListeners(unwrapValue(disclosure.isOpen));
    }

    onUnmounted(() => {
      cleanupOpenListeners?.();
      cancelOpening();
      cancelClosing();
    });
  });

  return {
    id,
    isOpen: disclosure.isOpen,
    dataset: disclosure.dataset,
    triggerRef,
    contentRef,
    popper,
    forceMount,
    portalTarget,
    openWithDelay,
    closeWithDelay,
    cancelOpening,
    cancelClosing,
    open,
    close,
    isTargetOnHoverCard,
  };
}
