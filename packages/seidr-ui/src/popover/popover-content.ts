import { isStr, isUndef } from "@fimbul-works/hvat";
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
  unwrapValue,
  wrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_POPOVER, DATA_PART_CONTENT } from "../constants.js";
import { useEscapeKeyDown } from "../hooks/use-escape-keydown.js";
import { useFocusScope } from "../hooks/use-focus-scope.js";
import { useHideOutside } from "../hooks/use-hide-outside.js";
import { useInteractOutside } from "../hooks/use-interact-outside.js";
import { usePreventScroll } from "../hooks/use-prevent-scroll.js";
import { PopperPositioner } from "../popper/popper-positioner.js";
import { extractARIAProps } from "../utils/aria.js";
import { contains } from "../utils/dom.js";
import { focusWithoutScrolling } from "../utils/focus-without-scrolling.js";
import { combineReactive, deriveId, mapReactive, orReactive, toARIABool } from "../utils/reactive.js";
import type { PopoverContentProps } from "./types.js";

/**
 * Floating content container element for a Popover (`role="dialog"`).
 * Under Option A portal ownership, `PopoverContent` never portals itself directly;
 * wrap it in `instance.Portal(...)` when portaling is desired.
 */
export function PopoverContent<T extends keyof SeidrElementTagNameMap = "div">(
  props: PopoverContentProps<T> = {} as PopoverContentProps<T>,
  children?: SeidrChild,
): DerivedValue<SeidrElementTagNameMap[T] | null> {
  const {
    as = "div" as T,
    instance: popover,
    dataComponent = DATA_COMPONENT_POPOVER,
    role = "dialog",
    id: customId,
    forceMount: contentForceMount,
    onOpenAutoFocus,
    onCloseAutoFocus,
    onEscapeKeyDown,
    onPointerDownOutside,
    onFocusOutside,
    onInteractOutside,
    ref: userRef,
    style: userStyle,
    ...rawRest
  } = props;

  if (!popover) {
    throw new SeidrError("PopoverContent requires an instance coordinator");
  }

  const [ariaProps, rest] = extractARIAProps(rawRest);
  const shouldMount = wrapValue(orReactive(contentForceMount, popover.forceMount, popover.isOpen));

  const renderContent = (): SeidrChild => {
    const resolvedId = customId ?? deriveId(popover.id, "content");
    const unregisterContentId = popover.registerContentId(resolvedId);

    const internalRef = createRef<HTMLElement>();
    const mergedRef = isRef(userRef) ? composeRefs(internalRef, userRef) : internalRef;

    internalRef.bind((el) => {
      popover.contentRef(el);
    });

    const isClosed = mapReactive(popover.isOpen, (o) => !o);

    let isRightClickOutside = false;
    let hasInteractedOutside = false;
    let hasPointerDownOutside = false;

    useEscapeKeyDown({
      isDisabled: isClosed,
      onEscapeKeyDown: (event) => {
        onEscapeKeyDown?.(event);
        if (!event.defaultPrevented) {
          popover.close();
        }
      },
    });

    useInteractOutside(internalRef, {
      isDisabled: isClosed,
      shouldExcludeElement: (element) =>
        contains(popover.triggerRef(), element) || contains(popover.anchorRef(), element),
      onPointerDownOutside: (event) => {
        onPointerDownOutside?.(event);
        if (unwrapValue(popover.isModal)) {
          isRightClickOutside = event.detail.isContextMenu;
          if (event.detail.isContextMenu) {
            event.preventDefault();
          }
        }
      },
      onFocusOutside: (event) => {
        onFocusOutside?.(event);
        if (popover.isOpen() && unwrapValue(popover.isModal)) {
          event.preventDefault();
        }
      },
      onInteractOutside: (event) => {
        onInteractOutside?.(event);
        if (!unwrapValue(popover.isModal)) {
          if (!event.defaultPrevented) {
            hasInteractedOutside = true;
            if (event.detail.originalEvent.type === "pointerdown") {
              hasPointerDownOutside = true;
            }
          }
          if (event.detail.originalEvent.type === "focusin" && hasPointerDownOutside) {
            event.preventDefault();
          }
        }
        if (!event.defaultPrevented && event.detail.originalEvent.type === "pointerdown") {
          popover.close();
        }
      },
    });

    const shouldTrapFocus = combineReactive([popover.isOpen, popover.isModal], () => {
      return popover.isOpen() && unwrapValue(popover.isModal);
    });

    useFocusScope(internalRef, {
      trapFocus: shouldTrapFocus,
      onMountAutoFocus: (event) => {
        if (!popover.isOpen()) {
          event.preventDefault();
          return;
        }
        onOpenAutoFocus?.(event);
      },
      onUnmountAutoFocus: (event) => {
        onCloseAutoFocus?.(event);
        if (!event.defaultPrevented) {
          const trigger = popover.triggerRef();
          if (trigger && !isRightClickOutside && !hasInteractedOutside) {
            focusWithoutScrolling(trigger);
          }
          event.preventDefault();
        }
        isRightClickOutside = false;
        hasInteractedOutside = false;
        hasPointerDownOutside = false;
      },
    });

    const isHideOutsideDisabled = combineReactive([popover.isOpen, popover.isModal], () => {
      return !(popover.isOpen() && unwrapValue(popover.isModal));
    });

    useHideOutside({
      isDisabled: isHideOutsideDisabled,
      targets: internalRef,
    });

    const isPreventScrollDisabled = combineReactive([popover.isOpen, popover.preventScroll], () => {
      return !(popover.isOpen() && unwrapValue(popover.preventScroll));
    });

    usePreventScroll({
      isDisabled: isPreventScrollDisabled,
    });

    if (getComponentScope()) {
      onUnmounted(() => {
        unregisterContentId();
        popover.contentRef(null);
        if (isRef(userRef)) {
          userRef(null);
        }
      });
    }

    const baseStyle = {
      position: "relative",
      "--seidr-popover-content-transform-origin": "var(--seidr-popper-content-transform-origin)",
    } as ReactiveStyleDeclaration;

    const combinedStyle = isStr(unwrapValue(userStyle))
      ? mapReactive(
          userStyle as ReactiveValue<string>,
          (s) =>
            `position: relative; --seidr-popover-content-transform-origin: var(--seidr-popper-content-transform-origin); ${s}`,
        )
      : mergeStyleProps(baseStyle, userStyle);

    const ariaLabelledBy = !isUndef(ariaProps.ariaLabelledBy) ? ariaProps.ariaLabelledBy : popover.titleId;
    const ariaDescribedBy = !isUndef(ariaProps.ariaDescribedBy) ? ariaProps.ariaDescribedBy : popover.descriptionId;

    const contentEl = $(
      as,
      {
        id: resolvedId,
        ref: mergedRef,
        role,
        tabIndex: -1,
        ariaModal: toARIABool(popover.isModal),
        ariaLabelledBy,
        ariaDescribedBy,
        ...(!isUndef(ariaProps.ariaLabel) ? { ariaLabel: ariaProps.ariaLabel } : {}),
        ...(!isUndef(ariaProps.ariaErrorMessage) ? { ariaErrorMessage: ariaProps.ariaErrorMessage } : {}),
        dataComponent,
        dataPart: DATA_PART_CONTENT,
        ...popover.dataset,
        style: combinedStyle,
        ...rest,
      } as SeidrElementProps<T>,
      children,
    );

    return PopperPositioner<"div">(
      {
        instance: popover.popper,
        dataComponent,
      },
      contentEl,
    );
  };

  return Show(shouldMount, renderContent) as DerivedValue<SeidrElementTagNameMap[T] | null>;
}
