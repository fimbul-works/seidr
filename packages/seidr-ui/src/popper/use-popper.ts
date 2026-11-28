import { isFn } from "@fimbul-works/hvat";
import {
  createRef,
  createValue,
  getComponentScope,
  inClient,
  isObservable,
  isRef,
  onUnmounted,
  type ReactiveValue,
  type Ref,
  unwrapValue,
  useId,
  type Value,
} from "@fimbul-works/seidr";
import {
  arrow,
  autoUpdate,
  computePosition,
  flip,
  hide,
  offset,
  platform,
  type ReferenceElement,
  shift,
  size,
} from "@floating-ui/dom";
import { useDirection } from "../hooks/use-direction.js";
import type { BasePlacement, Placement, UsePopperOptions, UsePopperResult } from "./types.js";
import { getAnchorElement, getTransformOrigin, isValidPlacement } from "./utils.js";

/**
 * Headless reactive coordinator for positioning a floating element relative to an anchor.
 */
export function usePopper(options: UsePopperOptions = {}): UsePopperResult {
  const {
    id: customId,
    gutter = 0,
    shift: shiftOffset = 0,
    flip: flipOption = true,
    slide = true,
    overlap = false,
    sameWidth = false,
    fitViewport = false,
    hideWhenDetached = false,
    detachedPadding = 0,
    arrowPadding = 4,
    overflowPadding = 8,
    onCurrentPlacementChange,
    getAnchorRect,
  } = options;

  const id = customId ?? useId("Popper");
  const preferredPlacement: ReactiveValue<Placement> = options.placement ?? "bottom";
  const currentPlacementState: Value<Placement> = createValue<Placement>(unwrapValue(preferredPlacement));

  const anchorRef: Ref<HTMLElement> = isRef<HTMLElement>(options.anchorRef)
    ? options.anchorRef
    : createRef<HTMLElement>();

  const contentRef: Ref<HTMLElement> = isRef<HTMLElement>(options.contentRef)
    ? options.contentRef
    : createRef<HTMLElement>();

  const positionerRef: Ref<HTMLElement> = createRef<HTMLElement>();
  const arrowRef: Ref<HTMLElement> = createRef<HTMLElement>();

  const direction = useDirection();

  const resolveAnchorElement = (): HTMLElement | null | undefined => {
    if (isObservable<HTMLElement | null | undefined>(options.anchorRef)) {
      return options.anchorRef();
    }
    if (isFn(options.anchorRef)) {
      return options.anchorRef();
    }
    return anchorRef();
  };

  const resolveContentElement = (): HTMLElement | null | undefined => {
    if (isObservable<HTMLElement | null | undefined>(options.contentRef)) {
      return options.contentRef();
    }
    if (isFn(options.contentRef)) {
      return options.contentRef();
    }
    return contentRef();
  };

  const resolveReferenceElement = (): ReferenceElement | null => {
    const anchorEl = resolveAnchorElement();
    if (anchorEl) {
      return getAnchorElement(anchorEl, getAnchorRect);
    }
    if (getAnchorRect?.(undefined)) {
      return getAnchorElement(undefined, getAnchorRect);
    }
    return null;
  };

  let cleanupAutoUpdate: (() => void) | undefined;
  let updateSeq = 0;

  const stopAutoUpdate = () => {
    cleanupAutoUpdate?.();
    cleanupAutoUpdate = undefined;
  };

  const updatePosition = async () => {
    const referenceEl = resolveReferenceElement();
    const floatingEl = positionerRef();
    const arrowEl = arrowRef();

    if (!referenceEl || !floatingEl) {
      return;
    }

    const seq = ++updateSeq;
    const arrowOffset = (arrowEl?.clientHeight || 0) / 2;
    const finalGutter = gutter + arrowOffset;

    floatingEl.style.setProperty("--seidr-popper-content-overflow-padding", `${overflowPadding}px`);

    const middlewareList = [
      offset(({ placement }) => {
        const hasAlignment = !!placement.split("-")[1];
        return {
          mainAxis: finalGutter,
          crossAxis: !hasAlignment ? shiftOffset : undefined,
          alignmentAxis: shiftOffset,
        };
      }),
    ];

    if (flipOption !== false) {
      const fallbackPlacements = typeof flipOption === "string" ? flipOption.split(" ") : undefined;

      if (fallbackPlacements !== undefined && !fallbackPlacements.every(isValidPlacement)) {
        throw new Error("`flip` expects a space-delimited list of placements");
      }

      middlewareList.push(
        flip({
          padding: overflowPadding,
          fallbackPlacements,
        }),
      );
    }

    if (slide || overlap) {
      middlewareList.push(
        shift({
          mainAxis: slide,
          crossAxis: overlap,
          padding: overflowPadding,
        }),
      );
    }

    middlewareList.push(
      size({
        padding: overflowPadding,
        apply({ availableWidth, availableHeight, rects }) {
          const referenceWidth = Math.round(rects.reference.width);
          const floorWidth = Math.floor(availableWidth);
          const floorHeight = Math.floor(availableHeight);

          floatingEl.style.setProperty("--seidr-popper-anchor-width", `${referenceWidth}px`);
          floatingEl.style.setProperty("--seidr-popper-content-available-width", `${floorWidth}px`);
          floatingEl.style.setProperty("--seidr-popper-content-available-height", `${floorHeight}px`);

          if (sameWidth) {
            floatingEl.style.width = `${referenceWidth}px`;
          }

          if (fitViewport) {
            floatingEl.style.maxWidth = `${floorWidth}px`;
            floatingEl.style.maxHeight = `${floorHeight}px`;
          }
        },
      }),
    );

    if (hideWhenDetached) {
      middlewareList.push(hide({ padding: detachedPadding }));
    }

    if (arrowEl) {
      middlewareList.push(arrow({ element: arrowEl, padding: arrowPadding }));
    }

    const pos = await computePosition(referenceEl, floatingEl, {
      placement: unwrapValue(preferredPlacement),
      strategy: "absolute",
      middleware: middlewareList,
      platform: {
        ...platform,
        isRTL: () => direction() === "rtl",
      },
    });

    if (seq !== updateSeq || positionerRef() !== floatingEl) {
      return;
    }

    if (currentPlacementState() !== pos.placement) {
      currentPlacementState(pos.placement);
      onCurrentPlacementChange?.(pos.placement);
    }

    floatingEl.style.setProperty(
      "--seidr-popper-content-transform-origin",
      getTransformOrigin(pos.placement, direction()),
    );

    const x = Math.round(pos.x);
    const y = Math.round(pos.y);

    floatingEl.style.top = "0";
    floatingEl.style.left = "0";
    floatingEl.style.transform = `translate3d(${x}px, ${y}px, 0)`;

    if (hideWhenDetached) {
      floatingEl.style.visibility = pos.middlewareData.hide?.referenceHidden ? "hidden" : "visible";
    }

    if (arrowEl && pos.middlewareData.arrow) {
      const { x: arrowX, y: arrowY } = pos.middlewareData.arrow;
      const baseDir = pos.placement.split("-")[0] as BasePlacement;

      Object.assign(arrowEl.style, {
        left: "",
        right: "",
        top: "",
        bottom: "",
      });

      Object.assign(arrowEl.style, {
        left: arrowX != null ? `${arrowX}px` : "",
        top: arrowY != null ? `${arrowY}px` : "",
        [baseDir]: "100%",
      });
    }

    // Sync z-index with content element if available
    const contentEl = resolveContentElement();
    if (contentEl) {
      floatingEl.style.zIndex = getComputedStyle(contentEl).zIndex;
    }
  };

  const startAutoUpdate = () => {
    stopAutoUpdate();

    const referenceEl = resolveReferenceElement();
    const floatingEl = positionerRef();

    if (!referenceEl || !floatingEl) {
      return;
    }

    cleanupAutoUpdate = autoUpdate(
      referenceEl,
      floatingEl,
      () => {
        void updatePosition();
      },
      {
        elementResize: typeof ResizeObserver === "function",
      },
    );
  };

  inClient(() => {
    if (isObservable<Placement>(preferredPlacement)) {
      preferredPlacement.watch(() => {
        void updatePosition();
      });
    }

    direction.watch(() => {
      void updatePosition();
    });

    positionerRef.bind((el) => {
      if (el) {
        startAutoUpdate();
        void updatePosition();
      } else {
        stopAutoUpdate();
      }
    });

    const anchorSource = isObservable<HTMLElement | null | undefined>(options.anchorRef)
      ? options.anchorRef
      : anchorRef;

    anchorSource.watch(() => {
      if (positionerRef()) {
        startAutoUpdate();
        void updatePosition();
      }
    });

    const contentSource = isObservable<HTMLElement | null | undefined>(options.contentRef)
      ? options.contentRef
      : contentRef;

    contentSource.watch((el) => {
      if (el && positionerRef()) {
        void updatePosition();
      }
    });

    arrowRef.watch(() => {
      if (positionerRef()) {
        void updatePosition();
      }
    });

    if (getComponentScope()) {
      onUnmounted(stopAutoUpdate);
    }
  });

  return {
    id,
    placement: preferredPlacement,
    currentPlacement: currentPlacementState,
    anchorRef,
    positionerRef,
    arrowRef,
    contentRef,
    updatePosition,
  };
}
