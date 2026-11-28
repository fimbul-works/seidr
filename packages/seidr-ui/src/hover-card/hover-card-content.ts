import {
  $,
  composeRefs,
  createRef,
  type DerivedValue,
  getComponentScope,
  isRef,
  mergeStyleProps,
  onUnmounted,
  type ReactiveStyleDeclaration,
  type ReactiveValue,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  Show,
  wrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_HOVER_CARD, DATA_PART_CONTENT } from "../constants.js";
import { useEscapeKeyDown } from "../hooks/use-escape-keydown.js";
import { useInteractOutside } from "../hooks/use-interact-outside.js";
import { PopperPositioner } from "../popper/popper-positioner.js";
import { composeEventHandlers } from "../utils/events.js";
import { mapReactive, orReactive } from "../utils/reactive.js";
import type { HoverCardContentProps } from "./types.js";

/**
 * Floating content container element for a HoverCard.
 * Under Option A portal ownership, `HoverCardContent` never portals itself directly;
 * wrap it in `instance.Portal(...)` when portaling is desired.
 */
export function HoverCardContent<T extends keyof SeidrElementTagNameMap = "div">(
  props: HoverCardContentProps<T> = {} as HoverCardContentProps<T>,
  children?: SeidrChild,
): DerivedValue<SeidrElementTagNameMap[T] | null> {
  const {
    as = "div" as T,
    instance: hoverCard,
    dataComponent = DATA_COMPONENT_HOVER_CARD,
    forceMount: contentForceMount,
    onEscapeKeyDown,
    onPointerDownOutside,
    ref: userRef,
    style: userStyle,
    onfocusin: userOnFocusIn,
    onfocusout: userOnFocusOut,
    ...rest
  } = props;

  if (!hoverCard) {
    throw new SeidrError("HoverCardContent requires an instance coordinator");
  }

  const isClosed = mapReactive(hoverCard.isOpen, (open) => !open);

  useEscapeKeyDown({
    isDisabled: isClosed,
    onEscapeKeyDown: (event) => {
      onEscapeKeyDown?.(event);
      if (!event.defaultPrevented) {
        hoverCard.close();
      }
    },
  });

  useInteractOutside(hoverCard.contentRef, {
    isDisabled: isClosed,
    shouldExcludeElement: (element) => hoverCard.isTargetOnHoverCard(element),
    onPointerDownOutside: (event) => {
      onPointerDownOutside?.(event);
      if (!event.defaultPrevented) {
        hoverCard.close();
      }
    },
  });

  const handleFocusIn = composeEventHandlers<FocusEvent>(
    userOnFocusIn,
    () => {
      hoverCard.cancelClosing();
    },
    { checkDefaultPrevented: true },
  );

  const handleFocusOut = composeEventHandlers<FocusEvent>(
    userOnFocusOut,
    (e) => {
      hoverCard.cancelOpening();

      const relatedTarget = e.relatedTarget instanceof Node ? e.relatedTarget : null;
      if (hoverCard.isTargetOnHoverCard(relatedTarget)) {
        return;
      }

      if (hoverCard.isOpen()) {
        hoverCard.closeWithDelay();
      }
    },
    { checkDefaultPrevented: true },
  );

  const handleFocusInEvent: EventListener = (e) => {
    handleFocusIn(e as FocusEvent);
  };

  const handleFocusOutEvent: EventListener = (e) => {
    handleFocusOut(e as FocusEvent);
  };

  const shouldMount = wrapValue(orReactive(contentForceMount, hoverCard.forceMount, hoverCard.isOpen));

  const renderContent = (): SeidrChild => {
    const internalRef = createRef<SeidrElementTagNameMap[T]>();
    const mergedRef = isRef(userRef) ? composeRefs(internalRef, userRef) : internalRef;

    let attachedEl: EventTarget | null = null;

    internalRef.bind((el) => {
      if (attachedEl) {
        attachedEl.removeEventListener("focusin", handleFocusInEvent);
        attachedEl.removeEventListener("focusout", handleFocusOutEvent);
      }
      attachedEl = el;
      if (el) {
        el.addEventListener("focusin", handleFocusInEvent);
        el.addEventListener("focusout", handleFocusOutEvent);
      }
      hoverCard.contentRef(el);
    });

    if (getComponentScope()) {
      onUnmounted(() => {
        if (attachedEl) {
          attachedEl.removeEventListener("focusin", handleFocusInEvent);
          attachedEl.removeEventListener("focusout", handleFocusOutEvent);
          attachedEl = null;
        }
        hoverCard.contentRef(null);
        if (isRef(userRef)) {
          userRef(null);
        }
      });
    }

    const baseStyle: ReactiveStyleDeclaration & Record<`--${string}`, ReactiveValue<string | undefined>> = {
      position: "relative",
      "--seidr-hovercard-content-transform-origin": "var(--seidr-popper-content-transform-origin)",
    };

    const contentEl = $(
      as,
      {
        ref: mergedRef,
        dataComponent,
        dataPart: DATA_PART_CONTENT,
        ...hoverCard.dataset,
        style: mergeStyleProps(baseStyle as ReactiveStyleDeclaration, userStyle),
        ...rest,
      } as SeidrElementProps<T>,
      children,
    );

    return PopperPositioner<"div">(
      {
        instance: hoverCard.popper,
        dataComponent,
      },
      contentEl,
    );
  };

  return Show(shouldMount, renderContent) as DerivedValue<SeidrElementTagNameMap[T] | null>;
}
