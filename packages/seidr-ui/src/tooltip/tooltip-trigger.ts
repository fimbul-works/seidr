import { isUndef } from "@fimbul-works/hvat";
import {
  $,
  composeRefs,
  createRef,
  getComponentScope,
  inClient,
  isRef,
  onUnmounted,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_TOOLTIP, DATA_PART_TRIGGER } from "../constants.js";
import { combineARIADescribedBy, extractARIAProps } from "../utils/aria.js";
import { getOwnerDocument } from "../utils/dom.js";
import { composeEventHandlers } from "../utils/events.js";
import { combineReactive, toARIABool, toDataAttr } from "../utils/reactive.js";
import type { TooltipTriggerProps } from "./types.js";

/**
 * Trigger element that opens a Tooltip when hovered or focused.
 *
 * Note: `tooltip.isDisabled` only suppresses opening the tooltip popup and never
 * disables the trigger element itself. Pass `disabled` directly on `TooltipTrigger`
 * to disable the trigger element.
 */
export function TooltipTrigger<T extends keyof SeidrElementTagNameMap = "button">(
  props: TooltipTriggerProps<T> = {} as TooltipTriggerProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "button" as T,
    instance: tooltip,
    dataComponent = DATA_COMPONENT_TOOLTIP,
    type,
    disabled: localDisabled,
    ariaDisabled: userAriaDisabled,
    ref: userRef,
    onpointerenter: userOnPointerEnter,
    onpointerleave: userOnPointerLeave,
    onpointerdown: userOnPointerDown,
    onclick: userOnClick,
    onfocus: userOnFocus,
    onblur: userOnBlur,
    ...rawRest
  } = props;

  if (!tooltip) {
    throw new SeidrError("TooltipTrigger requires an instance coordinator");
  }

  const [ariaProps, rest] = extractARIAProps(rawRest);

  const internalRef = createRef<SeidrElementTagNameMap[T]>();
  const mergedRef = isRef(userRef) ? composeRefs(internalRef, userRef) : internalRef;

  internalRef.bind((el) => {
    tooltip.triggerRef(el);
  });

  const isInteractionDisabled = (): boolean => Boolean(unwrapValue(localDisabled) || unwrapValue(tooltip.isDisabled));

  let isPointerDown = false;
  let isHovered = false;
  let isFocused = false;

  const handlePointerUp = () => {
    isPointerDown = false;
  };

  const handleShow = () => {
    if (!tooltip.isOpen() && (isHovered || isFocused)) {
      tooltip.openTooltip(isFocused);
    }
  };

  const handleHide = (immediate?: boolean) => {
    if (tooltip.isOpen() && !isHovered && !isFocused) {
      tooltip.hideTooltip(immediate);
    }
  };

  const handlePointerEnter = composeEventHandlers<PointerEvent>(
    userOnPointerEnter,
    (e) => {
      if (e.pointerType === "touch" || unwrapValue(tooltip.triggerOnFocusOnly) || isInteractionDisabled()) {
        return;
      }

      isHovered = true;
      handleShow();
    },
    { checkDefaultPrevented: true },
  );

  const handlePointerLeave = composeEventHandlers<PointerEvent>(userOnPointerLeave, (e) => {
    if (e.pointerType === "touch") {
      return;
    }

    isHovered = false;
    isFocused = false;

    if (tooltip.isOpen()) {
      handleHide();
    } else {
      tooltip.cancelOpening();
    }
  });

  const handlePointerDown = composeEventHandlers<PointerEvent>(userOnPointerDown, () => {
    isPointerDown = true;
    const doc = getOwnerDocument(internalRef());
    doc.addEventListener("pointerup", handlePointerUp, { once: true });
  });

  const handleClick = composeEventHandlers<PointerEvent>(userOnClick, () => {
    isHovered = false;
    isFocused = false;
    handleHide(true);
  });

  const handleFocus = composeEventHandlers<FocusEvent>(
    userOnFocus,
    () => {
      if (isInteractionDisabled() || isPointerDown) {
        return;
      }

      isFocused = true;
      handleShow();
    },
    { checkDefaultPrevented: true },
  );

  const handleBlur = composeEventHandlers<FocusEvent>(userOnBlur, (e) => {
    const relatedTarget = e.relatedTarget instanceof Node ? e.relatedTarget : null;
    if (tooltip.isTargetOnTooltip(relatedTarget)) {
      return;
    }

    isHovered = false;
    isFocused = false;
    handleHide(true);
  });

  inClient(() => {
    if (getComponentScope()) {
      onUnmounted(() => {
        const doc = getOwnerDocument(internalRef());
        doc.removeEventListener("pointerup", handlePointerUp);
        tooltip.triggerRef(null);
        if (isRef(userRef)) {
          userRef(null);
        }
      });
    }
  });

  const activeContentId = combineReactive([tooltip.isOpen, tooltip.contentId], () =>
    tooltip.isOpen() ? tooltip.contentId() : undefined,
  );

  const computedDescribedBy = combineARIADescribedBy({
    ariaDescribedBy: ariaProps.ariaDescribedBy,
    internalDescribedBy: activeContentId,
  });

  const isButton = as === "button";
  const resolvedAriaDisabled = !isButton
    ? (userAriaDisabled ?? (localDisabled !== undefined ? toARIABool(localDisabled) : undefined))
    : userAriaDisabled;

  return $(
    as,
    {
      ...rest,
      ref: mergedRef,
      type: isButton ? (type ?? "button") : type,
      ...(isButton && localDisabled !== undefined ? { disabled: localDisabled } : {}),
      ...(resolvedAriaDisabled !== undefined ? { ariaDisabled: resolvedAriaDisabled } : {}),
      ...(!isUndef(ariaProps.ariaLabel) ? { ariaLabel: ariaProps.ariaLabel } : {}),
      ...(!isUndef(ariaProps.ariaLabelledBy) ? { ariaLabelledBy: ariaProps.ariaLabelledBy } : {}),
      ...(!isUndef(ariaProps.ariaErrorMessage) ? { ariaErrorMessage: ariaProps.ariaErrorMessage } : {}),
      ariaDescribedBy: computedDescribedBy,
      dataComponent,
      dataPart: DATA_PART_TRIGGER,
      ...tooltip.dataset,
      ...(localDisabled !== undefined ? { dataDisabled: toDataAttr(localDisabled) } : {}),
      onpointerenter: handlePointerEnter,
      onpointerleave: handlePointerLeave,
      onpointerdown: handlePointerDown,
      onclick: handleClick,
      onfocus: handleFocus,
      onblur: handleBlur,
    } as SeidrElementProps<T>,
    children,
  );
}
