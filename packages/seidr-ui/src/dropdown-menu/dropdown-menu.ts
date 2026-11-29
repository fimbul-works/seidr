import { isUndef } from "@fimbul-works/hvat";
import { createComponent, type SeidrElementTagNameMap } from "@fimbul-works/seidr";
import { DATA_COMPONENT_DROPDOWN_MENU } from "../constants.js";
import { createDropdownMenu } from "./create-dropdown-menu.js";
import type { DropdownMenuProps, DropdownMenuRootProps, UseDropdownMenuOptions } from "./types.js";

/**
 * Unified all-in-one DropdownMenu component factory (Tier 1).
 * Composes Root, Trigger, Content, Portal, and List with full Popper floating
 * positioning, WAI-ARIA dropdown menu semantics, and roving keyboard navigation.
 */
function DropdownMenuFactory<T extends keyof SeidrElementTagNameMap = "div">(
  props: DropdownMenuProps<T> = {} as DropdownMenuProps<T>,
): SeidrElementTagNameMap[T] {
  const {
    id,
    dataComponent = DATA_COMPONENT_DROPDOWN_MENU,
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

  const options: UseDropdownMenuOptions = {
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

  const dropdown = createDropdownMenu(options);

  const contentEl = dropdown.Content({ items, ...contentProps }, children);
  const renderedContent = shouldPortal
    ? dropdown.Portal({ target: resolvedPortalTarget, ...portalProps, portal: true }, contentEl)
    : contentEl;

  return dropdown.Root<T>({ as, ...rootProps, ...rest } as Omit<DropdownMenuRootProps<T>, "instance">, [
    !isUndef(trigger) ? dropdown.Trigger(triggerProps, trigger) : null,
    renderedContent,
  ]);
}

/**
 * Unified all-in-one DropdownMenu component (Tier 1).
 */
export const DropdownMenu = createComponent(DropdownMenuFactory, "DropdownMenu");
