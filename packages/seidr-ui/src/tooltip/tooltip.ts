import { isUndef } from "@fimbul-works/hvat";
import { createComponent, type SeidrChild, type SeidrElementTagNameMap } from "@fimbul-works/seidr";
import { createTooltip } from "./create-tooltip.js";
import type { TooltipProps, TooltipRootProps } from "./types.js";

/**
 * All-in-One accessible Tooltip component factory (Tier 1).
 */
function TooltipFactory<T extends keyof SeidrElementTagNameMap = "div">(
  props: TooltipProps<T> = {} as TooltipProps<T>,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    trigger,
    content,
    showArrow = false,
    portal,
    portalTarget,
    portalProps,
    rootProps = {},
    triggerProps = {},
    contentProps = {},
    arrowProps = {},
    children: propsChildren,
    ...tooltipOptions
  } = props;

  const tooltip = createTooltip({
    portalTarget,
    ...tooltipOptions,
  });

  const resolvedContent = !isUndef(content) ? content : propsChildren;
  const contentChildren: SeidrChild = showArrow ? [resolvedContent, tooltip.Arrow(arrowProps)] : resolvedContent;
  const contentEl = tooltip.Content(contentProps, contentChildren);

  const shouldPortal = portal ?? Boolean(portalTarget ?? portalProps?.target ?? portalProps?.mount);
  const renderedContent = shouldPortal
    ? tooltip.Portal({ target: portalTarget, ...portalProps, portal: true }, contentEl)
    : contentEl;

  return tooltip.Root<T>({ as, ...rootProps } as Omit<TooltipRootProps<T>, "instance">, [
    !isUndef(trigger) ? tooltip.Trigger(triggerProps, trigger) : null,
    renderedContent,
  ]);
}

/**
 * Accessible Tooltip component (`role="tooltip"`, Tier 1).
 */
export const Tooltip = createComponent(TooltipFactory, "Tooltip");
