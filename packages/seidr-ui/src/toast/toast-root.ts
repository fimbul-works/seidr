import { isUndef } from "@fimbul-works/hvat";
import {
  $,
  composeRefs,
  createRef,
  inClient,
  isRef,
  mergeStyleProps,
  onUnmounted,
  type ReactiveStyleDeclaration,
  type Ref,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_PART_ROOT } from "../constants.js";
import { extractARIAProps } from "../utils/aria.js";
import { composeEventHandlers } from "../utils/events.js";
import { mapReactive, toDataAttr, toDataAttrInverted } from "../utils/reactive.js";
import type { ToastRootProps, ToastSwipeDirection, ToastSwipeEvent, ToastSwipeEventDetail } from "./types.js";

const TOAST_SWIPE_START_EVENT = "toast.swipeStart";
const TOAST_SWIPE_MOVE_EVENT = "toast.swipeMove";
const TOAST_SWIPE_CANCEL_EVENT = "toast.swipeCancel";
const TOAST_SWIPE_END_EVENT = "toast.swipeEnd";

const CSS_VAR_SWIPE_MOVE_X = "--seidr-toast-swipe-move-x";
const CSS_VAR_SWIPE_MOVE_Y = "--seidr-toast-swipe-move-y";
const CSS_VAR_SWIPE_END_X = "--seidr-toast-swipe-end-x";
const CSS_VAR_SWIPE_END_Y = "--seidr-toast-swipe-end-y";

function isDeltaInDirection(delta: { x: number; y: number }, direction: ToastSwipeDirection, threshold = 0): boolean {
  const deltaX = Math.abs(delta.x);
  const deltaY = Math.abs(delta.y);
  const isDeltaX = deltaX > deltaY;

  if (direction === "left" || direction === "right") {
    return isDeltaX && deltaX > threshold;
  }
  return !isDeltaX && deltaY > threshold;
}

function dispatchSwipeEvent(
  targetEl: HTMLElement,
  name: string,
  handler: ((event: ToastSwipeEvent) => void) | undefined,
  detail: ToastSwipeEventDetail,
): boolean {
  const event = new CustomEvent<ToastSwipeEventDetail>(name, {
    bubbles: true,
    cancelable: true,
    detail,
  }) as ToastSwipeEvent;

  if (handler) {
    targetEl.addEventListener(name, handler as EventListener, { once: true });
  }

  return targetEl.dispatchEvent(event);
}

/**
 * Root toast item (`<li role="status" tabIndex={0}>`).
 */
export function ToastRoot<T extends keyof SeidrElementTagNameMap = "li">(
  props: ToastRootProps<T> = {},
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "li" as T,
    instance: toast,
    id: customId,
    ref: userRef,
    role = "status",
    tabIndex = 0,
    style: userStyle,
    dataComponent,
    onkeydown: userOnKeyDown,
    onpointerdown: userOnPointerDown,
    onpointermove: userOnPointerMove,
    onpointerup: userOnPointerUp,
    ...rawRest
  } = props;

  if (!toast) {
    throw new SeidrError("ToastRoot requires a Toast instance coordinator");
  }

  const [ariaProps, rest] = extractARIAProps(rawRest);

  const rootRef = createRef<SeidrElementTagNameMap[T], Ref<SeidrElementTagNameMap[T]>>();
  const effectiveRef = isRef<SeidrElementTagNameMap[T]>(userRef)
    ? composeRefs<SeidrElementTagNameMap[T]>(rootRef, userRef)
    : rootRef;

  if (isRef(userRef)) {
    onUnmounted(() => {
      userRef(null);
    });
  }

  let pointerStart: { x: number; y: number } | null = null;
  let swipeDelta: { x: number; y: number } | null = null;
  let pendingClickSuppressor: {
    el: HTMLElement;
    listener: (event: MouseEvent) => void;
    timeoutId: ReturnType<typeof setTimeout>;
  } | null = null;

  const clearClickSuppressor = () => {
    if (pendingClickSuppressor) {
      pendingClickSuppressor.el.removeEventListener("click", pendingClickSuppressor.listener, true);
      clearTimeout(pendingClickSuppressor.timeoutId);
      pendingClickSuppressor = null;
    }
  };

  const suppressNextClick = (el: HTMLElement) => {
    clearClickSuppressor();
    const listener = (event: MouseEvent) => {
      event.preventDefault();
      clearClickSuppressor();
    };
    el.addEventListener("click", listener, true);
    const timeoutId = setTimeout(clearClickSuppressor, 0);
    pendingClickSuppressor = { el, listener, timeoutId };
  };

  inClient(() => {
    onUnmounted(() => {
      clearClickSuppressor();
    });
  });

  const handleKeyDown = composeEventHandlers<KeyboardEvent>(
    userOnKeyDown,
    (e) => {
      if (e.key !== "Escape") {
        return;
      }
      toast.onEscapeKeyDown?.(e);
      if (!e.defaultPrevented) {
        toast.close();
      }
    },
    { checkDefaultPrevented: true },
  );

  const handlePointerDown = composeEventHandlers<PointerEvent>(
    userOnPointerDown,
    (e) => {
      if (e.button !== 0) {
        return;
      }
      pointerStart = { x: e.clientX, y: e.clientY };
    },
    { checkDefaultPrevented: true },
  );

  const handlePointerMove = composeEventHandlers<PointerEvent>(
    userOnPointerMove,
    (e) => {
      const rootEl = rootRef();
      if (!pointerStart || !rootEl) {
        return;
      }

      const x = e.clientX - pointerStart.x;
      const y = e.clientY - pointerStart.y;
      const hasSwipeMoveStarted = Boolean(swipeDelta);
      const direction = unwrapValue(toast.swipeDirection);
      const isHorizontalSwipe = direction === "left" || direction === "right";
      const clamp = direction === "left" || direction === "up" ? Math.min : Math.max;

      const clampedX = isHorizontalSwipe ? clamp(0, x) : 0;
      const clampedY = !isHorizontalSwipe ? clamp(0, y) : 0;

      const moveStartBuffer = e.pointerType === "touch" ? 10 : 2;
      const delta = { x: clampedX, y: clampedY };
      const eventDetail: ToastSwipeEventDetail = { originalEvent: e, delta };

      if (hasSwipeMoveStarted) {
        swipeDelta = delta;
        if (dispatchSwipeEvent(rootEl, TOAST_SWIPE_MOVE_EVENT, toast.onSwipeMove, eventDetail)) {
          rootEl.setAttribute("data-swipe", "move");
          rootEl.style.setProperty(CSS_VAR_SWIPE_MOVE_X, `${delta.x}px`);
          rootEl.style.setProperty(CSS_VAR_SWIPE_MOVE_Y, `${delta.y}px`);
        }
      } else if (isDeltaInDirection(delta, direction, moveStartBuffer)) {
        if (dispatchSwipeEvent(rootEl, TOAST_SWIPE_START_EVENT, toast.onSwipeStart, eventDetail)) {
          swipeDelta = delta;
          rootEl.setAttribute("data-swipe", "start");
          const target = e.target as HTMLElement | null;
          if (target && typeof target.setPointerCapture === "function") {
            target.setPointerCapture(e.pointerId);
          }
        }
      } else if (Math.abs(x) > moveStartBuffer || Math.abs(y) > moveStartBuffer) {
        pointerStart = null;
      }
    },
    { checkDefaultPrevented: true },
  );

  const handlePointerUp = composeEventHandlers<PointerEvent>(userOnPointerUp, (e) => {
    const delta = swipeDelta;
    const target = e.target as HTMLElement | null;

    if (target && typeof target.hasPointerCapture === "function" && target.hasPointerCapture(e.pointerId)) {
      target.releasePointerCapture(e.pointerId);
    }

    swipeDelta = null;
    pointerStart = null;

    if (e.defaultPrevented) {
      return;
    }

    const rootEl = rootRef();
    if (delta && rootEl) {
      const eventDetail: ToastSwipeEventDetail = { originalEvent: e, delta };
      const direction = unwrapValue(toast.swipeDirection);
      const threshold = unwrapValue(toast.swipeThreshold);

      if (isDeltaInDirection(delta, direction, threshold)) {
        if (dispatchSwipeEvent(rootEl, TOAST_SWIPE_END_EVENT, toast.onSwipeEnd, eventDetail)) {
          rootEl.setAttribute("data-swipe", "end");
          rootEl.style.removeProperty(CSS_VAR_SWIPE_MOVE_X);
          rootEl.style.removeProperty(CSS_VAR_SWIPE_MOVE_Y);
          rootEl.style.setProperty(CSS_VAR_SWIPE_END_X, `${delta.x}px`);
          rootEl.style.setProperty(CSS_VAR_SWIPE_END_Y, `${delta.y}px`);
          toast.close();
        } else {
          rootEl.removeAttribute("data-swipe");
          rootEl.style.removeProperty(CSS_VAR_SWIPE_MOVE_X);
          rootEl.style.removeProperty(CSS_VAR_SWIPE_MOVE_Y);
        }
      } else {
        if (dispatchSwipeEvent(rootEl, TOAST_SWIPE_CANCEL_EVENT, toast.onSwipeCancel, eventDetail)) {
          rootEl.setAttribute("data-swipe", "cancel");
        }
        rootEl.style.removeProperty(CSS_VAR_SWIPE_MOVE_X);
        rootEl.style.removeProperty(CSS_VAR_SWIPE_MOVE_Y);
        rootEl.style.removeProperty(CSS_VAR_SWIPE_END_X);
        rootEl.style.removeProperty(CSS_VAR_SWIPE_END_Y);
      }

      suppressNextClick(rootEl);
    }
  });

  const baseStyle: ReactiveStyleDeclaration = {
    animation: mapReactive(toast.isAnimationEnabled, (enabled) => (enabled ? undefined : "none")),
    userSelect: "none",
    touchAction: "none",
  };

  return $<T>(
    as,
    {
      ...rest,
      id: customId ?? toast.id,
      ref: effectiveRef,
      role,
      tabIndex,
      style: mergeStyleProps(baseStyle, userStyle),
      ariaLive: mapReactive(toast.priority, (p) => (p === "high" ? "assertive" : "polite")),
      ariaAtomic: "true",
      ...(!isUndef(ariaProps.ariaLabel) ? { ariaLabel: ariaProps.ariaLabel } : {}),
      ...(!isUndef(ariaProps.ariaErrorMessage) ? { ariaErrorMessage: ariaProps.ariaErrorMessage } : {}),
      ariaLabelledBy: ariaProps.ariaLabelledBy ?? toast.titleId,
      ariaDescribedBy: ariaProps.ariaDescribedBy ?? toast.descriptionId,
      dataOpened: toDataAttr(toast.isOpen),
      dataClosed: toDataAttrInverted(toast.isOpen),
      dataSwipeDirection: toast.swipeDirection,
      dataComponent: dataComponent ?? toast.dataComponent,
      dataPart: DATA_PART_ROOT,
      onkeydown: handleKeyDown,
      onpointerdown: handlePointerDown,
      onpointermove: handlePointerMove,
      onpointerup: handlePointerUp,
    } as SeidrElementProps<T>,
    children,
  );
}
