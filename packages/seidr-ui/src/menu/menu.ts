import { isUndef } from "@fimbul-works/hvat";
import { createComponent, type SeidrElementTagNameMap } from "@fimbul-works/seidr";
import { DATA_COMPONENT_MENU } from "../constants.js";
import { createMenu } from "./create-menu.js";
import type { MenuProps, MenuRootProps, UseMenuOptions } from "./types.js";

/**
 * Unified all-in-one Menu dropdown component factory (Tier 1).
 * Composes Menu.Root, Menu.Trigger, Menu.Content, Menu.Portal, and Menu.List with full Popper floating
 * positioning, WAI-ARIA menu semantics, and roving keyboard navigation.
 */
function MenuFactory<T extends keyof SeidrElementTagNameMap = "div">(
  props: MenuProps<T> = {} as MenuProps<T>,
): SeidrElementTagNameMap[T] {
  const {
    id,
    dataComponent = DATA_COMPONENT_MENU,
    open,
    defaultOpen,
    onOpenChange,
    placement = "bottom-start",
    modal = true,
    preventScroll = false,
    forceMount = false,
    loop = true,
    closeOnSelect = true,
    parentMenu = null,
    getAnchorRect,
    portal,
    portalTarget,
    portalProps,
    as = "div" as T,
    trigger,
    items,
    rootProps = {},
    triggerProps = {},
    contentProps = {},
    children,
    ...rest
  } = props;

  const shouldPortal =
    portal ?? Boolean(portalTarget ?? portalProps?.mount ?? portalProps?.target ?? portalProps?.portalTarget);

  const resolvedPortalTarget = portalTarget ?? portalProps?.mount ?? portalProps?.target ?? portalProps?.portalTarget;

  const options: UseMenuOptions = {
    id,
    dataComponent,
    open,
    defaultOpen,
    onOpenChange,
    placement,
    modal,
    preventScroll,
    forceMount,
    loop,
    closeOnSelect,
    parentMenu,
    getAnchorRect,
    portal: shouldPortal,
    portalTarget: resolvedPortalTarget,
  };

  const menu = createMenu(options);

  const contentEl = menu.Content({ items, ...contentProps }, children);
  const renderedContent = shouldPortal
    ? menu.Portal({ target: resolvedPortalTarget, ...portalProps, portal: true }, contentEl)
    : contentEl;

  return menu.Root<T>({ as, ...rootProps, ...rest } as Omit<MenuRootProps<T>, "instance">, [
    !isUndef(trigger) ? menu.Trigger(triggerProps, trigger) : null,
    renderedContent,
  ]);
}

/**
 * Unified all-in-one Menu dropdown component (Tier 1).
 */
export const Menu = createComponent(MenuFactory, "Menu");
