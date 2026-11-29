import { isStr, isUndef } from "@fimbul-works/hvat";
import {
  $,
  composeRefs,
  createRef,
  getComponentScope,
  inClient,
  isRef,
  mergeStyleProps,
  onUnmounted,
  type ReactiveStyleDeclaration,
  type ReactiveValue,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_CONTEXT_MENU, DATA_PART_TRIGGER } from "../constants.js";
import { extractARIAProps } from "../utils/aria.js";
import { createDisclosureDataSet } from "../utils/dataset.js";
import { composeEventHandlers } from "../utils/events.js";
import { deriveId, mapReactive, toARIABool } from "../utils/reactive.js";
import type { ContextMenuTriggerProps } from "./types.js";

/**
 * Trigger container element for activating a ContextMenu via right-click or long-press.
 */
export function ContextMenuTrigger<T extends keyof SeidrElementTagNameMap = "div">(
  props: ContextMenuTriggerProps<T> = {} as ContextMenuTriggerProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance,
    disabled: disabledProp,
    dataComponent = DATA_COMPONENT_CONTEXT_MENU,
    id: userId,
    ref: userRef,
    style: userStyle,
    oncontextmenu: userOnContextMenu,
    onpointerdown: userOnPointerDown,
    onpointermove: userOnPointerMove,
    onpointercancel: userOnPointerCancel,
    onpointerup: userOnPointerUp,
    ...rawRest
  } = props;

  if (!instance) {
    throw new SeidrError("ContextMenuTrigger requires an instance coordinator");
  }

  const [ariaProps, rest] = extractARIAProps(rawRest);

  const resolvedId = userId ?? deriveId(instance.id, "trigger");
  const unregisterTriggerId = instance.registerTriggerId(resolvedId);

  const internalRef = createRef<HTMLElement>();
  const mergedRef = isRef(userRef) ? composeRefs(internalRef, userRef) : internalRef;

  internalRef.bind((el) => {
    instance.triggerRef(el);
  });

  const isDisabled: ReactiveValue<boolean> = disabledProp === undefined ? false : mapReactive(disabledProp, Boolean);

  let longPressTimeoutId: ReturnType<typeof setTimeout> | undefined;

  const clearLongPressTimeout = () => {
    inClient(() => {
      if (longPressTimeoutId !== undefined) {
        clearTimeout(longPressTimeoutId);
        longPressTimeoutId = undefined;
      }
    });
  };

  if (getComponentScope()) {
    onUnmounted(() => {
      clearLongPressTimeout();
      unregisterTriggerId();
      instance.triggerRef(null);
      if (isRef(userRef)) {
        userRef(null);
      }
    });
  }

  const isTouchOrPen = (e: PointerEvent): boolean => e.pointerType === "touch" || e.pointerType === "pen";

  const handleContextMenu = composeEventHandlers<PointerEvent>(
    userOnContextMenu,
    (e) => {
      if (unwrapValue(isDisabled)) {
        return;
      }

      clearLongPressTimeout();
      e.preventDefault();
      e.stopPropagation();

      instance.setAnchorRect({
        x: e.clientX,
        y: e.clientY,
        width: 0,
        height: 0,
      });

      if (instance.isOpen()) {
        instance.contentRef()?.focus();
      } else {
        instance.open();
      }
    },
    { checkDefaultPrevented: true },
  );

  const handlePointerDown = composeEventHandlers<PointerEvent>(userOnPointerDown, (e) => {
    if (!unwrapValue(isDisabled) && isTouchOrPen(e)) {
      clearLongPressTimeout();
      instance.setAnchorRect({
        x: e.clientX,
        y: e.clientY,
        width: 0,
        height: 0,
      });

      inClient(() => {
        longPressTimeoutId = setTimeout(() => {
          longPressTimeoutId = undefined;
          instance.open();
        }, 700);
      });
    }
  });

  const handlePointerMove = composeEventHandlers<PointerEvent>(userOnPointerMove, (e) => {
    if (!unwrapValue(isDisabled) && isTouchOrPen(e)) {
      clearLongPressTimeout();
    }
  });

  const handlePointerCancel = composeEventHandlers<PointerEvent>(userOnPointerCancel, (e) => {
    if (!unwrapValue(isDisabled) && isTouchOrPen(e)) {
      clearLongPressTimeout();
    }
  });

  const handlePointerUp = composeEventHandlers<PointerEvent>(userOnPointerUp, (e) => {
    if (!unwrapValue(isDisabled) && isTouchOrPen(e)) {
      clearLongPressTimeout();
    }
  });

  const baseStyle = {
    WebkitTouchCallout: "none",
  } as ReactiveStyleDeclaration;

  const combinedStyle = isStr(unwrapValue(userStyle))
    ? mapReactive(userStyle as ReactiveValue<string>, (s) => `-webkit-touch-callout: none; ${s}`)
    : mergeStyleProps(baseStyle, userStyle);

  const dataset = createDisclosureDataSet(instance.isOpen, isDisabled);

  return $(
    as,
    {
      id: resolvedId,
      ref: mergedRef,
      ariaDisabled: toARIABool(isDisabled),
      ...(!isUndef(ariaProps.ariaLabel) ? { ariaLabel: ariaProps.ariaLabel } : {}),
      ...(!isUndef(ariaProps.ariaLabelledBy) ? { ariaLabelledBy: ariaProps.ariaLabelledBy } : {}),
      ...(!isUndef(ariaProps.ariaDescribedBy) ? { ariaDescribedBy: ariaProps.ariaDescribedBy } : {}),
      ...(!isUndef(ariaProps.ariaErrorMessage) ? { ariaErrorMessage: ariaProps.ariaErrorMessage } : {}),
      dataComponent,
      dataPart: DATA_PART_TRIGGER,
      ...dataset,
      style: combinedStyle,
      oncontextmenu: handleContextMenu,
      onpointerdown: handlePointerDown,
      onpointermove: handlePointerMove,
      onpointercancel: handlePointerCancel,
      onpointerup: handlePointerUp,
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
