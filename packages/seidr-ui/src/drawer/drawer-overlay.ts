import {
  type DerivedValue,
  onUnmounted,
  type SeidrChild,
  type SeidrElementTagNameMap,
  SeidrError,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_DRAWER } from "../constants.js";
import { DialogOverlay } from "../dialog/dialog-overlay.js";
import type { DialogOverlayProps } from "../dialog/types.js";
import { contains } from "../utils/dom.js";
import { composeEventHandlers } from "../utils/events.js";
import type { DrawerDirection, DrawerOverlayProps, DrawerSwipeOffset } from "./types.js";
import { getDrawerController } from "./use-drawer.js";

const SWIPE_ACTIVATION_PX = 5;
const FLICK_MIN_DISTANCE_PX = 24;
const FALLBACK_AXIS_SIZE_PX = 300;

function computeSwipeDelta(direction: DrawerDirection, dx: number, dy: number): number {
  switch (direction) {
    case "bottom":
      return dy;
    case "top":
      return -dy;
    case "left":
      return -dx;
    case "right":
      return dx;
  }
}

function toSwipeOffset(direction: DrawerDirection, distance: number): DrawerSwipeOffset {
  switch (direction) {
    case "bottom":
      return { x: 0, y: distance };
    case "top":
      return { x: 0, y: -distance };
    case "left":
      return { x: -distance, y: 0 };
    case "right":
      return { x: distance, y: 0 };
  }
}

/**
 * Backdrop overlay for Drawer that handles swipe-to-dismiss toward the Drawer's origin edge
 * and tap-to-dismiss outside the Content panel.
 */
export function DrawerOverlay<T extends keyof SeidrElementTagNameMap = "div">(
  props: DrawerOverlayProps<T> = {} as DrawerOverlayProps<T>,
  children?: SeidrChild,
): DerivedValue<SeidrElementTagNameMap[T] | null> {
  const { instance: drawer, dataComponent = DATA_COMPONENT_DRAWER, onpointerdown: userOnPointerDown, ...rest } = props;

  if (!drawer) {
    throw new SeidrError("DrawerOverlay requires an instance coordinator");
  }

  const controller = getDrawerController(drawer);

  let activeGestureCleanup: (() => void) | null = null;

  const stopActiveGesture = () => {
    activeGestureCleanup?.();
    activeGestureCleanup = null;
  };

  let unbindProgress: (() => void) | undefined;
  drawer.overlayRef.bind((el) => {
    unbindProgress?.();
    unbindProgress = undefined;

    if (!el) {
      stopActiveGesture();
      return;
    }

    unbindProgress = drawer.swipeProgress.bind((progress) => {
      el.style.setProperty("--drawer-swipe-progress", String(progress));
    });
  });

  onUnmounted(() => {
    unbindProgress?.();
    unbindProgress = undefined;
    stopActiveGesture();
  });

  const handlePointerDown = composeEventHandlers<PointerEvent>(userOnPointerDown, (e) => {
    if (!unwrapValue(drawer.isOpen) || !unwrapValue(drawer.closeOnSwipe)) {
      return;
    }

    if (e.pointerType === "mouse" && e.button !== 0) {
      return;
    }

    const overlayEl = drawer.overlayRef();
    const targetNode = e.target as Node | null;
    if (!overlayEl || !targetNode || contains(drawer.contentRef(), targetNode)) {
      return;
    }

    stopActiveGesture();

    const outsidePrevented = controller?.consumeOutsidePrevented(e) ?? false;
    const startX = e.clientX;
    const startY = e.clientY;
    const startTime = performance.now();
    const pointerId = e.pointerId;
    const doc = overlayEl.ownerDocument;
    const direction = unwrapValue(drawer.direction);

    const contentRect = drawer.contentRef()?.getBoundingClientRect();
    const rawSize = direction === "left" || direction === "right" ? contentRect?.width : contentRect?.height;
    const axisSize = rawSize && rawSize > 0 ? rawSize : FALLBACK_AXIS_SIZE_PX;

    let didSwipe = false;
    let clampedDistance = 0;

    try {
      overlayEl.setPointerCapture?.(pointerId);
    } catch {
      // Synthetic pointer events in test environments may not support pointer capture
    }

    const cleanup = () => {
      doc.removeEventListener("pointermove", handlePointerMove);
      doc.removeEventListener("pointerup", handlePointerUp);
      doc.removeEventListener("pointercancel", handlePointerCancel);
      try {
        if (overlayEl.hasPointerCapture?.(pointerId)) {
          overlayEl.releasePointerCapture(pointerId);
        }
      } catch {
        // Ignore release failures when element is already detached
      }
      if (activeGestureCleanup === cleanup) {
        activeGestureCleanup = null;
      }
    };

    const handlePointerMove = (moveEvent: PointerEvent) => {
      if (moveEvent.pointerId !== pointerId) return;

      const dx = moveEvent.clientX - startX;
      const dy = moveEvent.clientY - startY;
      if (!didSwipe && Math.hypot(dx, dy) < SWIPE_ACTIVATION_PX) {
        return;
      }

      didSwipe = true;
      const rawDelta = computeSwipeDelta(direction, dx, dy);
      clampedDistance = Math.max(0, rawDelta);
      const progress = Math.min(1, clampedDistance / axisSize);
      controller?.setSwipeState(true, toSwipeOffset(direction, clampedDistance), progress);
    };

    const handlePointerUp = (upEvent: PointerEvent) => {
      if (upEvent.pointerId !== pointerId) return;
      cleanup();

      if (!didSwipe) {
        if (unwrapValue(drawer.closeOnOutsideClick) && !outsidePrevented) {
          drawer.close();
        }
        return;
      }

      const elapsedMs = Math.max(1, performance.now() - startTime);
      const velocity = clampedDistance / elapsedMs;
      const thresholdPx = axisSize * drawer.swipeThreshold;
      const shouldDismiss =
        clampedDistance >= thresholdPx ||
        (clampedDistance >= FLICK_MIN_DISTANCE_PX && velocity >= drawer.swipeVelocityThreshold);

      if (shouldDismiss) {
        // Re-enable CSS transition while preserving current swipe offset so exit animates from release position.
        controller?.finishSwipeForExit();
        void drawer.contentRef()?.offsetHeight;
        void overlayEl.offsetHeight;

        controller?.onSwipeEnd?.({
          dismissed: true,
          offset: clampedDistance,
          velocity,
          direction,
        });
        drawer.close();
        return;
      }

      controller?.resetSwipeState();
      controller?.onSwipeEnd?.({
        dismissed: false,
        offset: clampedDistance,
        velocity,
        direction,
      });
    };

    const handlePointerCancel = (cancelEvent: PointerEvent) => {
      if (cancelEvent.pointerId !== pointerId) return;
      cleanup();

      if (didSwipe) {
        controller?.resetSwipeState();
        controller?.onSwipeEnd?.({
          dismissed: false,
          offset: 0,
          velocity: 0,
          direction,
        });
      }
    };

    activeGestureCleanup = cleanup;
    doc.addEventListener("pointermove", handlePointerMove);
    doc.addEventListener("pointerup", handlePointerUp);
    doc.addEventListener("pointercancel", handlePointerCancel);
  });

  return DialogOverlay<T>(
    {
      ...rest,
      instance: drawer,
      dataComponent,
      onpointerdown: handlePointerDown,
    } as DialogOverlayProps<T>,
    children,
  );
}
