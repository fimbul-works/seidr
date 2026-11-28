import type { DerivedValue, SeidrChild, SeidrElementTagNameMap } from "@fimbul-works/seidr";
import { DATA_COMPONENT_HOVER_CARD } from "../constants.js";
import { PopperArrow } from "../popper/popper-arrow.js";
import type { PopperArrowProps } from "../popper/types.js";
import { createOverlayPortal } from "../utils/portal.js";
import { HoverCardContent } from "./hover-card-content.js";
import { HoverCardRoot } from "./hover-card-root.js";
import { HoverCardTrigger } from "./hover-card-trigger.js";
import type {
  HoverCardArrowProps,
  HoverCardContentProps,
  HoverCardInstance,
  HoverCardRootProps,
  HoverCardTriggerProps,
  UseHoverCardOptions,
} from "./types.js";
import { useHoverCard } from "./use-hover-card.js";

/**
 * Creates a HoverCard state coordinator instance with pre-bound compound element helpers (Tier 2).
 */
export function createHoverCard(options: UseHoverCardOptions = {}): HoverCardInstance {
  const instance = useHoverCard(options);

  const Root = <T extends keyof SeidrElementTagNameMap = "div">(
    props: Omit<HoverCardRootProps<T>, "instance"> = {} as Omit<HoverCardRootProps<T>, "instance">,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] =>
    HoverCardRoot<T>(
      { instance, dataComponent: DATA_COMPONENT_HOVER_CARD, ...props } as HoverCardRootProps<T>,
      children,
    );

  const Trigger = <T extends keyof SeidrElementTagNameMap = "a">(
    props: Omit<HoverCardTriggerProps<T>, "instance"> = {} as Omit<HoverCardTriggerProps<T>, "instance">,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] =>
    HoverCardTrigger<T>(
      { instance, dataComponent: DATA_COMPONENT_HOVER_CARD, ...props } as HoverCardTriggerProps<T>,
      children,
    );

  const PortalHelper = createOverlayPortal({
    defaultTarget: options.portalTarget,
    name: "HoverCardPortal",
  });

  const Content = <T extends keyof SeidrElementTagNameMap = "div">(
    props: Omit<HoverCardContentProps<T>, "instance"> = {} as Omit<HoverCardContentProps<T>, "instance">,
    children?: SeidrChild,
  ): DerivedValue<SeidrElementTagNameMap[T] | null> =>
    HoverCardContent<T>(
      { instance, dataComponent: DATA_COMPONENT_HOVER_CARD, ...props } as HoverCardContentProps<T>,
      children,
    );

  const Arrow = <T extends keyof SeidrElementTagNameMap = "div">(
    props: HoverCardArrowProps<T> = {} as HoverCardArrowProps<T>,
  ): SeidrElementTagNameMap[T] =>
    PopperArrow<T>({
      instance: instance.popper,
      dataComponent: DATA_COMPONENT_HOVER_CARD,
      ...props,
    } as PopperArrowProps<T>);

  return {
    ...instance,
    Root,
    Trigger,
    Portal: PortalHelper,
    Content,
    Arrow,
  };
}
