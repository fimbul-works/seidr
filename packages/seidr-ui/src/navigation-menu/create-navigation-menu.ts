import {
  type DerivedValue,
  getComponentScope,
  onUnmounted,
  type ReactiveValue,
  type SeidrChild,
  type SeidrElementTagNameMap,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_NAVIGATION_MENU } from "../constants.js";
import { createMenu as createMenuCore } from "../menu/create-menu.js";
import type { MenuContentProps } from "../menu/types.js";
import type { Placement } from "../popper/types.js";
import { contains } from "../utils/dom.js";
import { composeEventHandlers } from "../utils/events.js";
import { createOverlayPortal } from "../utils/portal.js";
import { mapReactive, orReactive } from "../utils/reactive.js";
import { NavigationMenuLink } from "./navigation-menu-link.js";
import { NavigationMenuList } from "./navigation-menu-list.js";
import { NavigationMenuMenu } from "./navigation-menu-menu.js";
import { NavigationMenuRoot } from "./navigation-menu-root.js";
import { NavigationMenuTrigger } from "./navigation-menu-trigger.js";
import { NavigationMenuViewport } from "./navigation-menu-viewport.js";
import type {
  NavigationMenuContentProps,
  NavigationMenuCreateMenuOptions,
  NavigationMenuInstance,
  NavigationMenuLinkProps,
  NavigationMenuListProps,
  NavigationMenuMenuInstance,
  NavigationMenuMenuProps,
  NavigationMenuPortalProps,
  NavigationMenuRootProps,
  NavigationMenuTriggerProps,
  NavigationMenuViewportProps,
  UseNavigationMenuOptions,
} from "./types.js";
import { useNavigationMenu } from "./use-navigation-menu.js";
import { isUndef } from "@fimbul-works/hvat";

/**
 * Creates a headless coordinator for a NavigationMenu system (Tier 2).
 * Returns pre-bound top-level element helpers (`Root`, `List`, `Menu`, `Link`, `Viewport`)
 * and `createMenu(value, options)` for creating explicitly bound dropdown menu handles.
 */
export function createNavigationMenu(options: UseNavigationMenuOptions = {}): NavigationMenuInstance {
  const { dataComponent = DATA_COMPONENT_NAVIGATION_MENU, ...navOptions } = options;
  const navMenu = useNavigationMenu({ dataComponent, ...navOptions });

  const createMenu = (
    menuValue: string,
    menuOptions: NavigationMenuCreateMenuOptions = {},
  ): NavigationMenuMenuInstance => {
    const { disabled: menuDisabledProp, ...restMenuOptions } = menuOptions;
    const menuDisabled: ReactiveValue<boolean> = !isUndef(menuDisabledProp)
      ? mapReactive(menuDisabledProp, Boolean)
      : false;

    let triggerDisabledGetter: () => boolean = () => false;
    const isMenuDisabled = (): boolean => Boolean(unwrapValue(menuDisabled)) || triggerDisabledGetter();

    const isThisMenuOpen = navMenu.value.as((v) => v === menuValue);

    const underlyingMenu = createMenuCore({
      dataComponent,
      portalTarget: navMenu.portalTarget,
      ...restMenuOptions,
      modal: false,
      placement:
        restMenuOptions.placement ??
        mapReactive(
          navMenu.orientation,
          (orientation): Placement => (orientation === "horizontal" ? "bottom-start" : "right-start"),
        ),
      open: isThisMenuOpen,
      onOpenChange: (open) => {
        if (open) {
          navMenu.openMenu(menuValue);
        } else if (navMenu.value() === menuValue) {
          navMenu.closeMenu();
        }
      },
    });

    const unregisterMenu = navMenu.registerMenu({
      value: menuValue,
      getTriggerElement: () => underlyingMenu.triggerRef(),
      getContentElement: () => underlyingMenu.contentRef(),
      containsTarget: (target) => underlyingMenu.containsNode(target),
      open: (autoFocusFirst) => {
        if (autoFocusFirst) {
          underlyingMenu.focusItem(autoFocusFirst === "last" ? "last" : "first");
        }
      },
      close: () => {
        // State transition is owned by navMenu.value; underlyingMenu watches isThisMenuOpen
        // and automatically clears highlight + closes child submenus.
      },
      focusTrigger: () => underlyingMenu.triggerRef()?.focus(),
      isDisabled: isMenuDisabled,
    });

    if (getComponentScope()) {
      onUnmounted(unregisterMenu);
    }

    const Trigger = <T extends keyof SeidrElementTagNameMap = "button">(
      props: Omit<NavigationMenuTriggerProps<T>, "instance" | "navigationMenuInstance" | "menuValue"> = {} as Omit<
        NavigationMenuTriggerProps<T>,
        "instance" | "navigationMenuInstance" | "menuValue"
      >,
      children?: SeidrChild,
    ): SeidrElementTagNameMap[T] => {
      const { disabled: triggerDisabledProp, ...triggerRest } = props;
      const effectiveDisabled = orReactive(menuDisabled, triggerDisabledProp);
      const localGetter = () => Boolean(unwrapValue(triggerDisabledProp));
      triggerDisabledGetter = localGetter;

      if (getComponentScope()) {
        onUnmounted(() => {
          if (triggerDisabledGetter === localGetter) {
            triggerDisabledGetter = () => false;
          }
        });
      }

      return NavigationMenuTrigger<T>(
        {
          dataComponent,
          menuValue,
          navigationMenuInstance: navMenu,
          instance: underlyingMenu,
          ...triggerRest,
          disabled: effectiveDisabled,
        } as NavigationMenuTriggerProps<T>,
        children,
      );
    };

    const Content = <T extends keyof SeidrElementTagNameMap = "div">(
      props: Omit<NavigationMenuContentProps<T>, "instance"> = {} as Omit<NavigationMenuContentProps<T>, "instance">,
      children?: SeidrChild,
    ): DerivedValue<SeidrElementTagNameMap[T] | null> => {
      const {
        onkeydown: userOnKeyDown,
        onpointerenter: userOnPointerEnter,
        onpointerleave: userOnPointerLeave,
        ...restProps
      } = props;

      const handleContentKeyDown = composeEventHandlers<KeyboardEvent>(
        userOnKeyDown,
        (e) => {
          if (unwrapValue(navMenu.orientation) !== "horizontal") return;

          if (e.key === "ArrowRight") {
            const target = e.target instanceof Element ? e.target : null;
            if (target?.closest("[data-part='SubTrigger']")) return;
            e.preventDefault();
            e.stopPropagation();
            navMenu.nextMenu(true);
            return;
          }

          if (e.key === "ArrowLeft") {
            const currentTarget = e.currentTarget instanceof Node ? e.currentTarget : null;
            const target = e.target instanceof Node ? e.target : null;
            if (currentTarget && target && !contains(currentTarget, target)) return;
            e.preventDefault();
            e.stopPropagation();
            navMenu.prevMenu(true);
          }
        },
        { checkDefaultPrevented: true },
      );

      const handlePointerEnter = composeEventHandlers<PointerEvent>(
        userOnPointerEnter,
        () => {
          navMenu.cancelTimers();
        },
        { checkDefaultPrevented: true },
      );

      const handlePointerLeave = composeEventHandlers<PointerEvent>(
        userOnPointerLeave,
        () => {
          navMenu.startLeaveTimer();
        },
        { checkDefaultPrevented: true },
      );

      return underlyingMenu.Content<T>(
        {
          dataComponent,
          ...restProps,
          onkeydown: handleContentKeyDown,
          onpointerenter: handlePointerEnter,
          onpointerleave: handlePointerLeave,
        } as Omit<MenuContentProps<T>, "instance">,
        children,
      );
    };

    const overlayPortal = createOverlayPortal({
      defaultTarget: underlyingMenu.portalTarget ?? navMenu.portalTarget,
      defaultPortal: true,
      name: "NavigationMenuPortal",
    });

    const Portal = (props: Omit<NavigationMenuPortalProps, "instance"> = {}, children?: SeidrChild): SeidrChild => {
      const { portalTarget: propPortalTarget, target, mount, portal, subInstance, children: propChildren } = props;

      const explicitTarget =
        mount ??
        target ??
        propPortalTarget ??
        subInstance?.portalTarget ??
        underlyingMenu.portalTarget ??
        navMenu.portalTarget;

      if (portal === false || explicitTarget) {
        return overlayPortal(
          {
            target: explicitTarget,
            portal,
            children: propChildren,
          },
          children,
        );
      }

      return mapReactive(navMenu.viewportRef, (viewportEl) =>
        overlayPortal(
          {
            target: viewportEl ?? undefined,
            portal,
            children: propChildren,
          },
          children,
        ),
      );
    };

    return {
      ...underlyingMenu,
      menuValue,
      Trigger,
      Portal,
      Content,
    };
  };

  const Root = <T extends keyof SeidrElementTagNameMap = "nav">(
    props: Omit<NavigationMenuRootProps<T>, "instance"> = {} as Omit<NavigationMenuRootProps<T>, "instance">,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] =>
    NavigationMenuRoot<T>({ dataComponent, ...props, instance: navMenu } as NavigationMenuRootProps<T>, children);

  const List = <T extends keyof SeidrElementTagNameMap = "ul">(
    props: Omit<NavigationMenuListProps<T>, "instance"> = {} as Omit<NavigationMenuListProps<T>, "instance">,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] =>
    NavigationMenuList<T>({ dataComponent, ...props, instance: navMenu } as NavigationMenuListProps<T>, children);

  const Menu = <T extends keyof SeidrElementTagNameMap = "li">(
    props: Omit<NavigationMenuMenuProps<T>, "instance">,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] =>
    NavigationMenuMenu<T>({ dataComponent, ...props, instance: navMenu } as NavigationMenuMenuProps<T>, children);

  const Link = <T extends keyof SeidrElementTagNameMap = "a">(
    props: Omit<NavigationMenuLinkProps<T>, "navigationMenuInstance"> = {} as Omit<
      NavigationMenuLinkProps<T>,
      "navigationMenuInstance"
    >,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] =>
    NavigationMenuLink<T>(
      { dataComponent, ...props, navigationMenuInstance: navMenu } as NavigationMenuLinkProps<T>,
      children,
    );

  const Viewport = <T extends keyof SeidrElementTagNameMap = "div">(
    props: Omit<NavigationMenuViewportProps<T>, "instance"> = {} as Omit<NavigationMenuViewportProps<T>, "instance">,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] =>
    NavigationMenuViewport<T>(
      { dataComponent, ...props, instance: navMenu } as NavigationMenuViewportProps<T>,
      children,
    );

  return {
    ...navMenu,
    createMenu,
    Root,
    List,
    Menu,
    Link,
    Viewport,
  };
}
