import { isUndef } from "@fimbul-works/hvat";
import { createComponent, type SeidrElementTagNameMap } from "@fimbul-works/seidr";
import { DATA_COMPONENT_CONTEXT_MENU } from "../constants.js";
import { createContextMenu } from "./create-context-menu.js";
import type { ContextMenuProps, ContextMenuRootProps, UseContextMenuOptions } from "./types.js";

/**
 * Unified all-in-one ContextMenu component factory (Tier 1).
 * Composes Root, Trigger (right-click / long-press target area), Content, Portal, and List with virtual
 * popper floating coordinates, WAI-ARIA context menu semantics, and roving keyboard navigation.
 */
function ContextMenuFactory<T extends keyof SeidrElementTagNameMap = "div">(
  props: ContextMenuProps<T> = {} as ContextMenuProps<T>,
): SeidrElementTagNameMap[T] {
  const {
    id,
    dataComponent = DATA_COMPONENT_CONTEXT_MENU,
    open,
    defaultOpen,
    onOpenChange,
    placement = "right-start",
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
    disabled = false,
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

  const options: UseContextMenuOptions = {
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

  const contextMenu = createContextMenu(options);

  const contentEl = contextMenu.Content({ items, ...contentProps }, children);
  const renderedContent = shouldPortal
    ? contextMenu.Portal({ target: resolvedPortalTarget, ...portalProps, portal: true }, contentEl)
    : contentEl;

  return contextMenu.Root<T>({ as, ...rootProps, ...rest } as Omit<ContextMenuRootProps<T>, "instance">, [
    !isUndef(trigger) ? contextMenu.Trigger({ disabled, ...triggerProps }, trigger) : null,
    renderedContent,
  ]);
}

/**
 * Unified all-in-one ContextMenu component (Tier 1).
 */
export const ContextMenu = createComponent(ContextMenuFactory, "ContextMenu");
