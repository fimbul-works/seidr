import { isUndef } from "@fimbul-works/hvat";
import { createComponent, type SeidrElementTagNameMap } from "@fimbul-works/seidr";
import { createHoverCard } from "./create-hover-card.js";
import type { HoverCardProps, HoverCardRootProps } from "./types.js";

/**
 * All-in-One accessible HoverCard component factory (Tier 1).
 */
function HoverCardFactory<T extends keyof SeidrElementTagNameMap = "div">(
  props: HoverCardProps<T> = {} as HoverCardProps<T>,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    trigger,
    href,
    target,
    rel,
    disabled,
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
    ...hoverCardOptions
  } = props;

  const hoverCard = createHoverCard({
    portalTarget,
    ...hoverCardOptions,
  });

  const resolvedContent = !isUndef(content) ? content : propsChildren;
  const contentEl = hoverCard.Content(contentProps, [resolvedContent, showArrow ? hoverCard.Arrow(arrowProps) : null]);

  const shouldPortal =
    portal ?? portalProps?.portal ?? Boolean(portalTarget ?? portalProps?.target ?? portalProps?.mount);
  const renderedContent = shouldPortal
    ? hoverCard.Portal({ target: portalTarget, ...portalProps, portal: true }, contentEl)
    : contentEl;

  return hoverCard.Root<T>({ as, ...rootProps } as Omit<HoverCardRootProps<T>, "instance">, [
    !isUndef(trigger)
      ? hoverCard.Trigger(
          {
            href,
            target,
            rel,
            disabled,
            ...triggerProps,
          },
          trigger,
        )
      : null,
    renderedContent,
  ]);
}

/**
 * Accessible HoverCard preview component (Tier 1).
 */
export const HoverCard = createComponent(HoverCardFactory, "HoverCard");
