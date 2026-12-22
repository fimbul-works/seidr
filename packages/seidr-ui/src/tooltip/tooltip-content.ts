import {
  $,
  composeRefs,
  createRef,
  type DerivedValue,
  isRef,
  mergeStyleProps,
  onBeforeUnmount,
  onUnmounted,
  type ReactiveStyleDeclaration,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  Show,
  waitForAnimations,
  wrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_TOOLTIP, DATA_PART_CONTENT } from "../constants.js";
import { useEscapeKeyDown } from "../hooks/use-escape-keydown.js";
import { useInteractOutside } from "../hooks/use-interact-outside.js";
import { PopperPositioner } from "../popper/popper-positioner.js";
import { extractARIAProps } from "../utils/aria.js";
import { deriveId, mapReactive } from "../utils/reactive.js";
import type { TooltipContentProps } from "./types.js";

/**
 * Floating content container element for a Tooltip (`role="tooltip"`).
 * Under Option A portal ownership, `TooltipContent` never portals itself directly;
 * wrap it in `instance.Portal(...)` when portaling is desired.
 */
export function TooltipContent<T extends keyof SeidrElementTagNameMap = "div">(
  props: TooltipContentProps<T> = {} as TooltipContentProps<T>,
  children?: SeidrChild,
): DerivedValue<SeidrElementTagNameMap[T] | null> {
  const {
    as = "div" as T,
    instance: tooltip,
    dataComponent = DATA_COMPONENT_TOOLTIP,
    onEscapeKeyDown,
    onPointerDownOutside,
    id: customId,
    ref: userRef,
    style: userStyle,
    ...rawRest
  } = props;

  if (!tooltip) {
    throw new SeidrError("TooltipContent requires an instance coordinator");
  }

  const [ariaProps, rest] = extractARIAProps(rawRest);

  const renderContent = (): SeidrChild => {
    const resolvedId = customId ?? deriveId(tooltip.id, "content");
    const unregisterContentId = tooltip.registerContentId(resolvedId);

    const internalRef = createRef<SeidrElementTagNameMap[T]>();
    const mergedRef = isRef(userRef) ? composeRefs(internalRef, userRef) : internalRef;

    internalRef.bind((el) => {
      tooltip.contentRef(el);
    });

    const isClosed = mapReactive(tooltip.isOpen, (open) => !open);

    useEscapeKeyDown({
      isDisabled: isClosed,
      onEscapeKeyDown: (event) => {
        onEscapeKeyDown?.(event);
        if (!event.defaultPrevented) {
          tooltip.hideTooltip(true);
        }
      },
    });

    useInteractOutside(tooltip.contentRef, {
      isDisabled: isClosed,
      shouldExcludeElement: (element) => tooltip.isTargetOnTooltip(element),
      onPointerDownOutside: (event) => {
        onPointerDownOutside?.(event);
        if (!event.defaultPrevented) {
          tooltip.hideTooltip(true);
        }
      },
    });

    onBeforeUnmount((signal) => {
      const el = internalRef();
      if (!el) return;
      el.setAttribute("data-exiting", "");
      return waitForAnimations(el, { signal });
    });

    onUnmounted(() => {
      unregisterContentId();
      tooltip.contentRef(null);
    });

    const baseStyle = {
      position: "relative",
      "--seidr-tooltip-content-transform-origin": "var(--seidr-popper-content-transform-origin)",
    } as ReactiveStyleDeclaration;

    const contentEl = $(
      as,
      {
        ...rest,
        id: resolvedId,
        ref: mergedRef,
        role: "tooltip",
        ariaLabel: ariaProps.ariaLabel,
        ariaLabelledBy: ariaProps.ariaLabelledBy,
        ariaDescribedBy: ariaProps.ariaDescribedBy,
        ariaErrorMessage: ariaProps.ariaErrorMessage,
        dataComponent,
        dataPart: DATA_PART_CONTENT,
        ...tooltip.dataset,
        style: mergeStyleProps(baseStyle, userStyle),
      } as SeidrElementProps<T>,
      children,
    );

    return PopperPositioner<"div">(
      {
        instance: tooltip.popper,
        dataComponent,
      },
      contentEl,
    );
  };

  return Show(wrapValue(tooltip.isOpen), renderContent) as DerivedValue<SeidrElementTagNameMap[T] | null>;
}
