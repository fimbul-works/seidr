import {
  createValue,
  inClient,
  type SeidrChild,
  type SeidrElementTagNameMap,
  unwrapValue,
  useId,
  type Value,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_CONTEXT_MENU } from "../constants.js";
import { createMenu } from "../menu/create-menu.js";
import type { AnchorRect } from "../popper/types.js";
import { ContextMenuTrigger } from "./context-menu-trigger.js";
import type { ContextMenuInstance, ContextMenuTriggerProps, UseContextMenuOptions } from "./types.js";

/**
 * Creates a headless coordinator for a ContextMenu (Tier 2).
 * Returns pre-bound element helpers with `dataComponent="ContextMenu"`, virtual anchor positioning,
 * right-click / touch long-press event management, and reactive observables.
 */
export function createContextMenu(options: UseContextMenuOptions = {}): ContextMenuInstance {
  const {
    id = useId("ContextMenu"),
    dataComponent = DATA_COMPONENT_CONTEXT_MENU,
    placement = "right-start",
    getAnchorRect: customGetAnchorRect,
    ...rest
  } = options;

  const anchorRectState: Value<AnchorRect> = createValue<AnchorRect>(
    {
      x: 0,
      y: 0,
      width: 0,
      height: 0,
    },
    { hydrate: false },
  );

  const menu = createMenu({
    id,
    dataComponent,
    placement,
    getAnchorRect: (anchor) => {
      if (customGetAnchorRect) {
        return customGetAnchorRect(anchor);
      }
      return anchorRectState();
    },
    ...rest,
  });

  const setAnchorRect = (rect: AnchorRect) => {
    anchorRectState(rect);
    if (unwrapValue(menu.isOpen)) {
      inClient(() => {
        menu.popper.updatePosition();
      });
    }
  };

  const instance: ContextMenuInstance = {
    ...menu,
    anchorRect: anchorRectState.as((r) => r),
    setAnchorRect,
    Trigger: <T extends keyof SeidrElementTagNameMap = "div">(
      props: Omit<ContextMenuTriggerProps<T>, "instance"> = {} as Omit<ContextMenuTriggerProps<T>, "instance">,
      children?: SeidrChild,
    ): SeidrElementTagNameMap[T] =>
      ContextMenuTrigger<T>({ dataComponent, ...props, instance } as ContextMenuTriggerProps<T>, children),
  };

  return instance;
}
