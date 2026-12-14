import {
  composeRefs,
  createRef,
  type DerivedValue,
  isRef,
  onUnmounted,
  type SeidrChild,
  type SeidrElementTagNameMap,
  SeidrError,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_DRAWER } from "../constants.js";
import { DialogContent } from "../dialog/dialog-content.js";
import type { DialogContentProps } from "../dialog/types.js";
import type { InteractOutsideEvent, PointerDownOutsideEvent } from "../hooks/use-interact-outside.js";
import { contains } from "../utils/dom.js";
import type { DrawerContentProps } from "./types.js";
import { getDrawerController } from "./use-drawer.js";

/**
 * Main content panel for Drawer.
 * Applies reactive swipe CSS variables (`--drawer-swipe-x`, `--drawer-swipe-y`, `--drawer-swipe-progress`)
 * driven by Overlay drag gestures, and coordinates outside pointer dismissal with `DrawerOverlay`.
 */
export function DrawerContent<T extends keyof SeidrElementTagNameMap = "div">(
  props: DrawerContentProps<T> = {} as DrawerContentProps<T>,
  children?: SeidrChild,
): DerivedValue<SeidrElementTagNameMap[T] | null> {
  const {
    instance: drawer,
    dataComponent = DATA_COMPONENT_DRAWER,
    renderContent: renderContentProp,
    onPointerDownOutside: userOnPointerDownOutside,
    onInteractOutside: userOnInteractOutside,
    ref: userRef,
    ...rest
  } = props;

  if (!drawer) {
    throw new SeidrError("DrawerContent requires an instance coordinator");
  }

  const controller = getDrawerController(drawer);

  const internalRef = createRef<HTMLElement>();
  const mergedRef = isRef(userRef) ? composeRefs(internalRef, userRef) : internalRef;

  let unbindOffset: (() => void) | undefined;
  let unbindProgress: (() => void) | undefined;

  const cleanupSwipeBindings = () => {
    unbindOffset?.();
    unbindOffset = undefined;
    unbindProgress?.();
    unbindProgress = undefined;
  };

  internalRef.bind((el) => {
    cleanupSwipeBindings();
    if (!el) return;

    unbindOffset = drawer.swipeOffset.bind(({ x, y }) => {
      el.style.setProperty("--drawer-swipe-x", `${x}px`);
      el.style.setProperty("--drawer-swipe-y", `${y}px`);
    });

    unbindProgress = drawer.swipeProgress.bind((progress) => {
      el.style.setProperty("--drawer-swipe-progress", String(progress));
    });
  });

  onUnmounted(cleanupSwipeBindings);

  const handlePointerDownOutside = (event: PointerDownOutsideEvent) => {
    userOnPointerDownOutside?.(event);
    if (event.defaultPrevented) {
      controller?.markOutsidePrevented(event.detail.originalEvent);
    }
  };

  const handleInteractOutside = (event: InteractOutsideEvent) => {
    userOnInteractOutside?.(event);
    if (event.defaultPrevented) {
      controller?.markOutsidePrevented(event.detail.originalEvent);
      return;
    }

    // When swipe-to-dismiss is active and pointerdown starts on the Overlay,
    // defer dismissal to DrawerOverlay's pointerup/swipe-end decision.
    const originalEvent = event.detail.originalEvent;
    const targetNode = originalEvent.target as Node | null;
    if (
      originalEvent.type === "pointerdown" &&
      unwrapValue(drawer.closeOnSwipe) &&
      contains(drawer.overlayRef(), targetNode) &&
      !contains(drawer.contentRef(), targetNode)
    ) {
      event.preventDefault();
    }
  };

  const wrappedRenderContent = renderContentProp
    ? () => renderContentProp({ ...drawer, closeDrawer: drawer.close, closeDialog: drawer.close })
    : undefined;

  return DialogContent<T>(
    {
      ...rest,
      instance: drawer,
      dataComponent,
      ref: mergedRef,
      renderContent: wrappedRenderContent,
      onPointerDownOutside: handlePointerDownOutside,
      onInteractOutside: handleInteractOutside,
    } as DialogContentProps<T>,
    children,
  );
}
