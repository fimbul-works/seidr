import {
  type DerivedValue,
  getComponentScope,
  isObservable,
  onUnmounted,
  type ReactiveValue,
  type SeidrChild,
  type SeidrElementTagNameMap,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_MENUBAR } from "../constants.js";
import { createMenu as createMenuCore } from "../menu/create-menu.js";
import type { MenuContentProps } from "../menu/types.js";
import { closestComposed, containsComposed, getActiveElement, getEventTarget } from "../utils/dom.js";
import { composeEventHandlers } from "../utils/events.js";
import { focusWithoutScrolling } from "../utils/focus-without-scrolling.js";
import { createOverlayPortal } from "../utils/portal.js";
import { orReactive } from "../utils/reactive.js";
import { MenubarMenu } from "./menubar-menu.js";
import { MenubarRoot } from "./menubar-root.js";
import { MenubarTrigger } from "./menubar-trigger.js";
import type {
  CreateMenubarMenuOptions,
  MenubarContentProps,
  MenubarInstance,
  MenubarMenuInstance,
  MenubarMenuProps,
  MenubarPortalProps,
  MenubarRootProps,
  MenubarTriggerProps,
  UseMenubarOptions,
} from "./types.js";
import { useMenubar } from "./use-menubar.js";
import { isNullish, isUndef } from "@fimbul-works/hvat";

/**
 * Checks whether the current target, active element, or highlighted item inside
 * `contentEl` is an enabled submenu trigger.
 */
function isActiveSubmenuTrigger(contentEl: HTMLElement | null, targetEl: Element | null): boolean {
  if (!contentEl) return false;

  const isEnabledSubTrigger = (el: Element | null): boolean =>
    Boolean(
      el &&
        containsComposed(contentEl, el) &&
        (el.getAttribute("aria-haspopup") === "menu" || el.getAttribute("data-part") === "SubTrigger") &&
        el.getAttribute("aria-disabled") !== "true" &&
        !el.hasAttribute("data-disabled"),
    );

  const targetItem = targetEl ? closestComposed(targetEl, '[role="menuitem"]') : null;
  if (isEnabledSubTrigger(targetItem)) {
    return true;
  }

  const activeEl = getActiveElement(contentEl);
  if (isEnabledSubTrigger(activeEl)) {
    return true;
  }

  return Boolean(
    contentEl.querySelector(
      '[data-highlighted][aria-haspopup="menu"]:not([data-disabled]), [data-highlighted][data-part="SubTrigger"]:not([data-disabled])',
    ),
  );
}

/**
 * Creates a headless coordinator for a Menubar system (Tier 2).
 * Returns pre-bound `Root`, `Menu`, and `createMenu` helpers along with reactive navigation state.
 */
export function createMenubar(options: UseMenubarOptions = {}): MenubarInstance {
  const { dataComponent = DATA_COMPONENT_MENUBAR, ...menubarOptions } = options;
  const menubar = useMenubar({ dataComponent, ...menubarOptions });

  const createdMenus = new Map<string, MenubarMenuInstance>();

  const createMenu = (menuValue: string, menuOptions?: CreateMenubarMenuOptions): MenubarMenuInstance => {
    const { disabled: menuDisabledOption, ...restMenuOptions } = menuOptions ?? {};
    const isThisMenuOpen = menubar.value.as((v) => v === menuValue);

    let isTriggerDisabled = false;
    const isDisabledFn = (): boolean => Boolean(unwrapValue(menuDisabledOption)) || isTriggerDisabled;

    const syncDisabledState = (disabled: boolean) => {
      if (disabled) {
        if (menubar.value() === menuValue) {
          menubar.closeMenu();
        }
        menubar.reconcileActiveTrigger();
      } else if (isNullish(menubar.activeTrigger())) {
        menubar.reconcileActiveTrigger();
      }
    };

    if (isObservable<boolean>(menuDisabledOption)) {
      menuDisabledOption.watch((d) => {
        syncDisabledState(Boolean(d) || isTriggerDisabled);
      });
    }

    const resolvedPortalTarget = restMenuOptions.portalTarget ?? menubar.portalTarget;
    const resolvedPortal = restMenuOptions.portal ?? menubar.portal;

    const underlyingMenu = createMenuCore({
      dataComponent,
      portal: resolvedPortal,
      portalTarget: resolvedPortalTarget,
      ...restMenuOptions,
      modal: false,
      placement: restMenuOptions.placement ?? (menubar.orientation === "horizontal" ? "bottom-start" : "right-start"),
      open: isThisMenuOpen,
      onOpenChange: (open) => {
        if (open) {
          menubar.openMenu(menuValue);
        } else if (menubar.value() === menuValue) {
          menubar.closeMenu();
        }
      },
    });

    const unregisterMenu = menubar.registerMenu({
      value: menuValue,
      getTriggerElement: () => underlyingMenu.triggerRef(),
      getContentElement: () => underlyingMenu.contentRef(),
      containsTarget: (target) => underlyingMenu.containsNode(target),
      open: (autoFocus) => {
        underlyingMenu.open();
        if (autoFocus === "last") {
          underlyingMenu.focusItem("last");
        } else if (autoFocus === true || autoFocus === "first") {
          underlyingMenu.focusItem("first");
        }
      },
      close: () => underlyingMenu.close(),
      focusTrigger: () => {
        const triggerEl = underlyingMenu.triggerRef();
        if (triggerEl) {
          focusWithoutScrolling(triggerEl);
        }
      },
      isDisabled: isDisabledFn,
    });

    const overlayPortal = createOverlayPortal({
      defaultTarget: resolvedPortalTarget,
      defaultPortal: resolvedPortal ?? true,
      name: "MenubarPortal",
    });

    const Portal = (props: MenubarPortalProps = {}, children?: SeidrChild): SeidrChild => {
      const {
        portalTarget: propPortalTarget,
        target,
        mount,
        portal: propPortal,
        instance: propInst,
        subInstance,
        children: propChildren,
      } = props;
      const targetInst = subInstance ?? propInst ?? underlyingMenu;
      return overlayPortal(
        {
          target: target ?? propPortalTarget ?? targetInst.portalTarget,
          mount,
          portal: propPortal,
          children: propChildren,
        },
        children,
      );
    };

    const Trigger = <T extends keyof SeidrElementTagNameMap = "button">(
      props: Omit<MenubarTriggerProps<T>, "instance" | "menubarInstance" | "menuValue"> = {} as Omit<
        MenubarTriggerProps<T>,
        "instance" | "menubarInstance" | "menuValue"
      >,
      children?: SeidrChild,
    ): SeidrElementTagNameMap[T] => {
      const { disabled: triggerDisabledProp, ...restTriggerProps } = props;

      let unbindTriggerDisabled: (() => void) | undefined;
      if (isObservable<boolean>(triggerDisabledProp)) {
        unbindTriggerDisabled = triggerDisabledProp.bind((d) => {
          isTriggerDisabled = Boolean(d);
          syncDisabledState(isDisabledFn());
        });
      } else if (!isUndef(triggerDisabledProp)) {
        isTriggerDisabled = Boolean(triggerDisabledProp);
        if (isTriggerDisabled) {
          syncDisabledState(true);
        }
      }

      if (getComponentScope() && (unbindTriggerDisabled || !isUndef(triggerDisabledProp))) {
        onUnmounted(() => {
          unbindTriggerDisabled?.();
          isTriggerDisabled = false;
        });
      }

      const effectiveDisabled: ReactiveValue<boolean> | undefined = isUndef(menuDisabledOption)
        ? triggerDisabledProp
        : isUndef(triggerDisabledProp)
          ? menuDisabledOption
          : orReactive(menuDisabledOption, triggerDisabledProp);

      return MenubarTrigger<T>(
        {
          dataComponent,
          ...restTriggerProps,
          disabled: effectiveDisabled,
          menuValue,
          menubarInstance: menubar,
          instance: underlyingMenu,
        } as MenubarTriggerProps<T>,
        children,
      );
    };

    const Content = <T extends keyof SeidrElementTagNameMap = "div">(
      props: Omit<MenubarContentProps<T>, "instance"> = {} as Omit<MenubarContentProps<T>, "instance">,
      children?: SeidrChild,
    ): DerivedValue<SeidrElementTagNameMap[T] | null> => {
      const { onkeydown: userOnKeyDown, ...restProps } = props;

      const handleContentKeyDown = composeEventHandlers<KeyboardEvent>(
        userOnKeyDown,
        (e) => {
          if (menubar.orientation !== "horizontal") return;
          if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;

          const currentTarget = e.currentTarget as HTMLElement | null;
          const eventTarget = getEventTarget(e) ?? (e.target as Node | null);
          if (currentTarget && eventTarget && !containsComposed(currentTarget, eventTarget)) {
            return;
          }

          const targetEl = eventTarget instanceof Element ? eventTarget : null;
          const closestMenu = targetEl ? closestComposed(targetEl, '[role="menu"]') : null;
          if (closestMenu && currentTarget && closestMenu !== currentTarget) {
            return;
          }

          if (e.key === "ArrowRight") {
            if (isActiveSubmenuTrigger(currentTarget, targetEl)) {
              return;
            }
            e.preventDefault();
            e.stopPropagation();
            menubar.nextMenu(true, "first");
            return;
          }

          if (e.key === "ArrowLeft") {
            e.preventDefault();
            e.stopPropagation();
            menubar.prevMenu(true, "first");
          }
        },
        { checkDefaultPrevented: true },
      );

      return underlyingMenu.Content<T>(
        {
          dataComponent,
          ...restProps,
          onkeydown: handleContentKeyDown,
        } as Omit<MenuContentProps<T>, "instance">,
        children,
      );
    };

    const menuInstance: MenubarMenuInstance = {
      ...underlyingMenu,
      menuValue,
      Portal,
      Trigger,
      Content,
    };

    createdMenus.set(menuValue, menuInstance);

    if (getComponentScope()) {
      onUnmounted(() => {
        unregisterMenu();
        if (createdMenus.get(menuValue) === menuInstance) {
          createdMenus.delete(menuValue);
        }
      });
    }

    return menuInstance;
  };

  const Root = <T extends keyof SeidrElementTagNameMap = "div">(
    props: Omit<MenubarRootProps<T>, "instance"> = {} as Omit<MenubarRootProps<T>, "instance">,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] =>
    MenubarRoot<T>({ dataComponent, ...props, instance: menubar } as MenubarRootProps<T>, children);

  const Menu = <T extends keyof SeidrElementTagNameMap = "div">(
    props: Omit<MenubarMenuProps<T>, "instance">,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] => {
    const menuInst = createdMenus.get(props.value);
    return MenubarMenu<T>(
      {
        dataComponent,
        menuInstance: menuInst,
        ...props,
        instance: menubar,
      } as MenubarMenuProps<T>,
      children,
    );
  };

  return {
    ...menubar,
    createMenu,
    Root,
    Menu,
  };
}
