import {
  $,
  composeRefs,
  createRef,
  getComponentScope,
  isRef,
  onUnmounted,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_HOVER_CARD, DATA_PART_TRIGGER } from "../constants.js";
import { composeEventHandlers } from "../utils/events.js";
import { combineReactive, mapReactive, toARIABool, toDataAttr } from "../utils/reactive.js";
import type { HoverCardTriggerProps } from "./types.js";

/**
 * Trigger link or element that opens a HoverCard when hovered or focused.
 */
export function HoverCardTrigger<T extends keyof SeidrElementTagNameMap = "a">(
  props: HoverCardTriggerProps<T> = {} as HoverCardTriggerProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "a" as T,
    instance: hoverCard,
    dataComponent = DATA_COMPONENT_HOVER_CARD,
    href,
    target,
    rel,
    disabled: disabledProp,
    ref: userRef,
    onpointerenter: userOnPointerEnter,
    onpointerleave: userOnPointerLeave,
    onfocus: userOnFocus,
    onblur: userOnBlur,
    ...rest
  } = props;

  if (!hoverCard) {
    throw new SeidrError("HoverCardTrigger requires an instance coordinator");
  }

  const internalRef = createRef<SeidrElementTagNameMap[T]>();
  const mergedRef = isRef(userRef) ? composeRefs(internalRef, userRef) : internalRef;

  internalRef.bind((el) => {
    hoverCard.triggerRef(el);
  });

  const isDisabled = () => Boolean(unwrapValue(disabledProp));

  const handlePointerEnter = composeEventHandlers<PointerEvent>(
    userOnPointerEnter,
    (e) => {
      if (e.pointerType === "touch" || isDisabled()) {
        return;
      }

      hoverCard.cancelClosing();

      if (!hoverCard.isOpen()) {
        hoverCard.openWithDelay();
      }
    },
    { checkDefaultPrevented: true },
  );

  const handlePointerLeave = composeEventHandlers<PointerEvent>(userOnPointerLeave, (e) => {
    if (e.pointerType === "touch") {
      return;
    }

    hoverCard.cancelOpening();
  });

  const handleFocus = composeEventHandlers<FocusEvent>(
    userOnFocus,
    () => {
      if (isDisabled()) {
        return;
      }

      hoverCard.cancelClosing();

      if (!hoverCard.isOpen()) {
        hoverCard.openWithDelay();
      }
    },
    { checkDefaultPrevented: true },
  );

  const handleBlur = composeEventHandlers<FocusEvent>(userOnBlur, (e) => {
    hoverCard.cancelOpening();

    const relatedTarget = e.relatedTarget instanceof Node ? e.relatedTarget : null;
    if (hoverCard.isTargetOnHoverCard(relatedTarget)) {
      return;
    }

    hoverCard.closeWithDelay();
  });

  if (getComponentScope()) {
    onUnmounted(() => {
      hoverCard.cancelOpening();
      hoverCard.triggerRef(null);
      if (isRef(userRef)) {
        userRef(null);
      }
    });
  }

  const resolvedRole = mapReactive(disabledProp, (d) => (as !== "a" || d ? "link" : undefined));
  const resolvedTabIndex = mapReactive(disabledProp, (d) => (as !== "a" && !d ? 0 : undefined));
  const resolvedHref = combineReactive([disabledProp, href], () =>
    !unwrapValue(disabledProp) ? unwrapValue(href) : undefined,
  );

  return $(
    as,
    {
      ref: mergedRef,
      role: resolvedRole,
      tabIndex: resolvedTabIndex,
      href: resolvedHref,
      target,
      rel,
      ariaDisabled: toARIABool(disabledProp),
      dataComponent,
      dataPart: DATA_PART_TRIGGER,
      ...hoverCard.dataset,
      dataDisabled: toDataAttr(disabledProp),
      onpointerenter: handlePointerEnter,
      onpointerleave: handlePointerLeave,
      onfocus: handleFocus,
      onblur: handleBlur,
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
