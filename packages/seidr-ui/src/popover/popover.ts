import { isArr, isUndef } from "@fimbul-works/hvat";
import { createComponent, type SeidrChild, type SeidrElementTagNameMap } from "@fimbul-works/seidr";
import { DATA_COMPONENT_POPOVER } from "../constants.js";
import { createPopover } from "./create-popover.js";
import type { PopoverProps, PopoverRootProps } from "./types.js";

/**
 * All-in-One accessible Popover component factory (Tier 1).
 */
function PopoverFactory<T extends keyof SeidrElementTagNameMap = "div">(
  props: PopoverProps<T> = {} as PopoverProps<T>,
): SeidrElementTagNameMap[T] {
  const {
    id,
    open,
    defaultOpen,
    onOpenChange,
    modal,
    preventScroll,
    forceMount,
    portal,
    portalTarget,
    portalProps,
    anchorRef,
    getAnchorRect,
    placement,
    gutter,
    shift,
    flip,
    slide,
    overlap,
    sameWidth,
    fitViewport,
    hideWhenDetached,
    detachedPadding,
    arrowPadding,
    overflowPadding,
    onCurrentPlacementChange,
    as = "div" as T,
    dataComponent = DATA_COMPONENT_POPOVER,
    trigger,
    anchor,
    title,
    description,
    closeButton = false,
    content,
    showArrow = false,
    rootProps,
    triggerProps,
    anchorProps,
    contentProps,
    titleProps,
    descriptionProps,
    closeButtonProps,
    arrowProps,
    children: propsChildren,
    ...rest
  } = props;

  const popover = createPopover({
    id,
    open,
    defaultOpen,
    onOpenChange,
    modal,
    preventScroll,
    forceMount,
    portal,
    portalTarget,
    anchorRef,
    getAnchorRect,
    placement,
    gutter,
    shift,
    flip,
    slide,
    overlap,
    sameWidth,
    fitViewport,
    hideWhenDetached,
    detachedPadding,
    arrowPadding,
    overflowPadding,
    onCurrentPlacementChange,
  });

  const resolvedContent = !isUndef(content) ? content : propsChildren;
  const contentChildren: SeidrChild[] = [];

  if (!isUndef(title)) {
    contentChildren.push(popover.Title({ dataComponent, ...titleProps }, title));
  }

  if (!isUndef(description)) {
    contentChildren.push(popover.Description({ dataComponent, ...descriptionProps }, description));
  }

  if (isArr(resolvedContent)) {
    contentChildren.push(...resolvedContent);
  } else if (!isUndef(resolvedContent)) {
    contentChildren.push(resolvedContent);
  }

  if (closeButton !== false) {
    contentChildren.push(
      popover.CloseButton({ dataComponent, ...closeButtonProps }, closeButton === true ? "✕" : closeButton),
    );
  }

  if (showArrow) {
    contentChildren.push(popover.Arrow({ dataComponent, ...arrowProps }));
  }

  const contentEl = popover.Content({ dataComponent, ...contentProps }, contentChildren);
  const shouldPortal =
    portal ?? Boolean(portalTarget ?? portalProps?.mount ?? portalProps?.target ?? portalProps?.portalTarget);

  const renderedContent = shouldPortal
    ? popover.Portal({ target: portalTarget, ...portalProps, portal: true }, contentEl)
    : contentEl;

  const triggerEl = !isUndef(trigger) ? popover.Trigger({ dataComponent, ...triggerProps }, trigger) : null;

  const rootChildren: SeidrChild[] = [];

  if (!isUndef(anchor)) {
    rootChildren.push(popover.Anchor({ dataComponent, ...anchorProps }, anchor));
    if (triggerEl) {
      rootChildren.push(triggerEl);
    }
  } else if (!isUndef(anchorProps)) {
    rootChildren.push(popover.Anchor({ dataComponent, ...anchorProps }, triggerEl ?? undefined));
  } else if (triggerEl) {
    rootChildren.push(triggerEl);
  }

  rootChildren.push(renderedContent);

  return popover.Root<T>(
    { as, dataComponent, ...rootProps, ...rest } as Omit<PopoverRootProps<T>, "instance">,
    rootChildren,
  );
}

/**
 * Accessible Popover component (`role="dialog"`, Tier 1).
 */
export const Popover = createComponent(PopoverFactory, "Popover");
