import type {
  CleanupFunction,
  DerivedValue,
  ObservableValue,
  ReactiveValue,
  Ref,
  SeidrChild,
  SeidrElementProps,
  SeidrElementTagNameMap,
} from "@fimbul-works/seidr";
import type {
  MenuArrowProps,
  MenuCheckboxItemOptions,
  MenuCheckboxItemProps,
  MenuContentOptions,
  MenuContentProps,
  MenuGroupLabelOptions,
  MenuGroupLabelProps,
  MenuGroupOptions,
  MenuGroupProps,
  MenuIconOptions,
  MenuIconProps,
  MenuInstance,
  MenuItemDescriptionOptions,
  MenuItemDescriptionProps,
  MenuItemDescriptor,
  MenuItemIndicatorOptions,
  MenuItemIndicatorProps,
  MenuItemLabelOptions,
  MenuItemLabelProps,
  MenuItemOptions,
  MenuItemProps,
  MenuPortalProps,
  MenuRadioGroupOptions,
  MenuRadioGroupProps,
  MenuRadioItemOptions,
  MenuRadioItemProps,
  MenuSeparatorOptions,
  MenuSeparatorProps,
  MenuSubContentOptions,
  MenuSubContentProps,
  MenuSubOptions,
  MenuSubProps,
  MenuSubTriggerOptions,
  MenuSubTriggerProps,
  MenuTriggerOptions,
  UseMenuOptions,
} from "../menu/types.js";

export type NavigationMenuOrientation = "horizontal" | "vertical";

export interface NavigationMenuRegistration {
  value: string;
  getTriggerElement: () => HTMLElement | null;
  getContentElement?: () => HTMLElement | null;
  containsTarget?: (target: Node) => boolean;
  open: (autoFocusFirst?: boolean | "first" | "last") => void;
  close: () => void;
  focusTrigger: () => void;
  isDisabled: () => boolean;
}

export interface UseNavigationMenuOptions {
  /** Unique identifier for the navigation menu coordinator. */
  id?: ReactiveValue<string>;
  /** Custom data-component attribute prefix. Defaults to "NavigationMenu". */
  dataComponent?: string;
  /** Controlled value of the currently open menu, or null when closed. */
  value?: ReactiveValue<string | null>;
  /** Default value of the menu that should be open when initially rendered. */
  defaultValue?: string | null;
  /** Event handler called when the active menu changes. */
  onValueChange?: (value: string | null) => void;
  /** Delay in milliseconds before opening a menu on hover. Defaults to 200ms. */
  delayDuration?: number;
  /** Grace period in milliseconds to switch between triggers or keep the menu open. Defaults to 300ms. */
  skipDelayDuration?: number;
  /** The orientation of the navigation menu. Defaults to "horizontal". */
  orientation?: ReactiveValue<NavigationMenuOrientation>;
  /** When true, keyboard navigation loops from last item to first and vice versa. Defaults to true. */
  loop?: ReactiveValue<boolean>;
  /** Whether to portal menu dropdowns by default in Tier 1. */
  portal?: boolean;
  /** Optional target element to portal the navigation menu dropdowns into (e.g. `getDocument().body`). */
  portalTarget?: HTMLElement;
}

export interface UseNavigationMenuResult {
  /** Unique identifier for the navigation menu instance. */
  id: ReactiveValue<string>;
  /** Custom data-component prefix. */
  dataComponent: string;
  /** Value of the currently open menu, or null when none are open (static or read-only). */
  value: ReactiveValue<string | null>;
  /** Value of the trigger that currently holds roving tabIndex="0" (read-only). */
  activeTrigger: ObservableValue<string | null>;
  /** Updates the currently active roving-tabIndex trigger key. */
  setActiveTrigger: (value: string | null) => void;
  /** Orientation of the navigation menu. */
  orientation: ReactiveValue<NavigationMenuOrientation>;
  /** Optional target element to portal the navigation menu dropdowns into. */
  portalTarget?: HTMLElement;
  /** Static or derived observable indicating whether any menu in the navigation menu is open. */
  isOpen: ReactiveValue<boolean>;
  /** Delay in milliseconds before opening a menu on hover. */
  delayDuration: number;
  /** Grace period in milliseconds for switching between menus. */
  skipDelayDuration: number;
  /** Sets the currently open menu. */
  openMenu: (menuValue: string, autoFocusFirst?: boolean | "first" | "last") => void;
  /** Closes any open menu. */
  closeMenu: () => void;
  /** Focuses and optionally opens the next menu in sequence. */
  nextMenu: (open?: boolean) => void;
  /** Focuses and optionally opens the previous menu in sequence. */
  prevMenu: (open?: boolean) => void;
  /** Focuses the first menu trigger. */
  firstMenu: () => void;
  /** Focuses the last menu trigger. */
  lastMenu: () => void;
  /** Starts the hover-intent timer to open a menu. */
  startHoverTimer: (menuValue: string) => void;
  /** Starts the leave timer to close the menu after the cursor exits. */
  startLeaveTimer: () => void;
  /** Cancels any active hover or leave timers. */
  cancelTimers: () => void;
  /** Registers a menu or link into the navigation coordinator. */
  registerMenu: (registration: NavigationMenuRegistration) => CleanupFunction;
  /** Keyboard handler attached to the root / list element. */
  handleListKeyDown: (e: KeyboardEvent) => void;
  /** Ref to the root container element. */
  rootRef: Ref<HTMLElement>;
  /** Ref to the shared viewport element (if rendered). */
  viewportRef: Ref<HTMLElement>;
}

export interface NavigationMenuCreateMenuOptions extends Omit<UseMenuOptions, "open" | "onOpenChange"> {
  /** Whether this menu trigger is disabled. */
  disabled?: ReactiveValue<boolean>;
}

export interface NavigationMenuMenuInstance extends Omit<MenuInstance, "Trigger" | "Portal" | "Content"> {
  /** The unique value identifier for this specific menu. */
  menuValue: string;
  /** Pre-bound trigger helper wired to the navigation menu coordinator. */
  Trigger: <T extends keyof SeidrElementTagNameMap = "button">(
    props?: Omit<NavigationMenuTriggerProps<T>, "instance" | "navigationMenuInstance" | "menuValue">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  /** Pre-bound portal helper targeting `mount ?? target ?? portalTarget ?? viewportRef() ?? body`. */
  Portal: (props?: Omit<NavigationMenuPortalProps, "instance">, children?: SeidrChild) => SeidrChild;
  /** Pre-bound floating dropdown content helper wired to hover intent and horizontal arrow navigation. */
  Content: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<NavigationMenuContentProps<T>, "instance">,
    children?: SeidrChild,
  ) => DerivedValue<SeidrElementTagNameMap[T] | null>;
}

export interface NavigationMenuInstance extends UseNavigationMenuResult {
  /** Creates and binds an individual top-level menu inside the navigation menu. */
  createMenu: (menuValue: string, menuOptions?: NavigationMenuCreateMenuOptions) => NavigationMenuMenuInstance;

  /** NavigationMenu root `<nav>` container factory. */
  Root: <T extends keyof SeidrElementTagNameMap = "nav">(
    props?: Omit<NavigationMenuRootProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** NavigationMenu `<ul>` list container factory (`role="menubar"`). */
  List: <T extends keyof SeidrElementTagNameMap = "ul">(
    props?: Omit<NavigationMenuListProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Individual menu item container factory (`<li>`). */
  Menu: <T extends keyof SeidrElementTagNameMap = "li">(
    props: Omit<NavigationMenuMenuProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Direct navigation link item factory (`<a>`). */
  Link: <T extends keyof SeidrElementTagNameMap = "a">(
    props?: Omit<NavigationMenuLinkProps<T>, "navigationMenuInstance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Optional shared viewport container factory. */
  Viewport: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<NavigationMenuViewportProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
}

// ---------------------------------------------------------------------------
// Subcomponent Options & Props
// ---------------------------------------------------------------------------

export interface NavigationMenuRootOptions<T extends keyof SeidrElementTagNameMap = "nav"> {
  as?: T;
  dataComponent?: string;
  instance?: UseNavigationMenuResult;
  children?: SeidrChild;
}
export type NavigationMenuRootProps<T extends keyof SeidrElementTagNameMap = "nav"> = NavigationMenuRootOptions<T> &
  SeidrElementProps<T>;

export interface NavigationMenuListOptions<T extends keyof SeidrElementTagNameMap = "ul"> {
  as?: T;
  dataComponent?: string;
  instance?: UseNavigationMenuResult;
  children?: SeidrChild;
}
export type NavigationMenuListProps<T extends keyof SeidrElementTagNameMap = "ul"> = NavigationMenuListOptions<T> &
  SeidrElementProps<T>;

export interface NavigationMenuMenuOptions<T extends keyof SeidrElementTagNameMap = "li"> {
  as?: T;
  value: string;
  dataComponent?: string;
  instance?: UseNavigationMenuResult;
  children?: SeidrChild;
}
export type NavigationMenuMenuProps<T extends keyof SeidrElementTagNameMap = "li"> = NavigationMenuMenuOptions<T> &
  Omit<SeidrElementProps<T>, "value">;

export interface NavigationMenuTriggerOptions<T extends keyof SeidrElementTagNameMap = "button">
  extends MenuTriggerOptions<T> {
  navigationMenuInstance?: UseNavigationMenuResult;
  menuValue?: string;
  children?: SeidrChild;
}
export type NavigationMenuTriggerProps<T extends keyof SeidrElementTagNameMap = "button"> =
  NavigationMenuTriggerOptions<T> & Omit<SeidrElementProps<T>, "disabled" | "type">;

export interface NavigationMenuLinkOptions<T extends keyof SeidrElementTagNameMap = "a"> {
  as?: T;
  dataComponent?: string;
  href?: ReactiveValue<string | undefined>;
  target?: ReactiveValue<string | undefined>;
  rel?: ReactiveValue<string | undefined>;
  value?: ReactiveValue<string>;
  disabled?: ReactiveValue<boolean>;
  navigationMenuInstance?: UseNavigationMenuResult;
  children?: SeidrChild;
}
export type NavigationMenuLinkProps<T extends keyof SeidrElementTagNameMap = "a"> = NavigationMenuLinkOptions<T> &
  Omit<SeidrElementProps<T>, "value" | "disabled" | "href" | "target" | "rel">;

export interface NavigationMenuViewportOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  as?: T;
  dataComponent?: string;
  instance?: UseNavigationMenuResult;
  children?: SeidrChild;
}
export type NavigationMenuViewportProps<T extends keyof SeidrElementTagNameMap = "div"> =
  NavigationMenuViewportOptions<T> & SeidrElementProps<T>;

export type NavigationMenuContentOptions<T extends keyof SeidrElementTagNameMap = "div"> = MenuContentOptions<T>;
export type NavigationMenuContentProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuContentProps<T>;
export type NavigationMenuPortalProps = MenuPortalProps;

export type NavigationMenuItemOptions<T extends keyof SeidrElementTagNameMap = "div"> = MenuItemOptions<T>;
export type NavigationMenuItemProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuItemProps<T>;

export type NavigationMenuCheckboxItemOptions<T extends keyof SeidrElementTagNameMap = "div"> =
  MenuCheckboxItemOptions<T>;
export type NavigationMenuCheckboxItemProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuCheckboxItemProps<T>;

export type NavigationMenuRadioGroupOptions<T extends keyof SeidrElementTagNameMap = "div"> = MenuRadioGroupOptions<T>;
export type NavigationMenuRadioGroupProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuRadioGroupProps<T>;

export type NavigationMenuRadioItemOptions<T extends keyof SeidrElementTagNameMap = "div"> = MenuRadioItemOptions<T>;
export type NavigationMenuRadioItemProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuRadioItemProps<T>;

export type NavigationMenuSubOptions<T extends keyof SeidrElementTagNameMap = "div"> = MenuSubOptions<T>;
export type NavigationMenuSubProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuSubProps<T>;

export type NavigationMenuSubTriggerOptions<T extends keyof SeidrElementTagNameMap = "div"> = MenuSubTriggerOptions<T>;
export type NavigationMenuSubTriggerProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuSubTriggerProps<T>;

export type NavigationMenuSubContentOptions<T extends keyof SeidrElementTagNameMap = "div"> = MenuSubContentOptions<T>;
export type NavigationMenuSubContentProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuSubContentProps<T>;

export type NavigationMenuSeparatorOptions<T extends keyof SeidrElementTagNameMap = "hr"> = MenuSeparatorOptions<T>;
export type NavigationMenuSeparatorProps<T extends keyof SeidrElementTagNameMap = "hr"> = MenuSeparatorProps<T>;

export type NavigationMenuGroupOptions<T extends keyof SeidrElementTagNameMap = "div"> = MenuGroupOptions<T>;
export type NavigationMenuGroupProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuGroupProps<T>;

export type NavigationMenuGroupLabelOptions<T extends keyof SeidrElementTagNameMap = "span"> = MenuGroupLabelOptions<T>;
export type NavigationMenuGroupLabelProps<T extends keyof SeidrElementTagNameMap = "span"> = MenuGroupLabelProps<T>;

export type NavigationMenuItemLabelOptions<T extends keyof SeidrElementTagNameMap = "span"> = MenuItemLabelOptions<T>;
export type NavigationMenuItemLabelProps<T extends keyof SeidrElementTagNameMap = "span"> = MenuItemLabelProps<T>;

export type NavigationMenuItemDescriptionOptions<T extends keyof SeidrElementTagNameMap = "span"> =
  MenuItemDescriptionOptions<T>;
export type NavigationMenuItemDescriptionProps<T extends keyof SeidrElementTagNameMap = "span"> =
  MenuItemDescriptionProps<T>;

export type NavigationMenuItemIndicatorOptions<T extends keyof SeidrElementTagNameMap = "span"> =
  MenuItemIndicatorOptions<T>;
export type NavigationMenuItemIndicatorProps<T extends keyof SeidrElementTagNameMap = "span"> =
  MenuItemIndicatorProps<T>;

export type NavigationMenuIconOptions<T extends keyof SeidrElementTagNameMap = "span"> = MenuIconOptions<T>;
export type NavigationMenuIconProps<T extends keyof SeidrElementTagNameMap = "span"> = MenuIconProps<T>;

export type NavigationMenuArrowProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuArrowProps<T>;

/**
 * High-level declarative descriptor for each item in Tier 1 `NavigationMenu`.
 */
export interface NavigationMenuItemDescriptor {
  /** Optional explicit key for reactive List reconciliation. */
  key?: string;
  /** Unique identifier for the item. Required for dropdown menus. */
  value?: string;
  /** Display label or trigger content. */
  trigger: SeidrChild;
  /** When provided, renders as a direct navigation link instead of a dropdown menu. */
  href?: string;
  /** Link target attribute (e.g. "_blank"). */
  target?: string;
  /** Link rel attribute. */
  rel?: string;
  /** Child menu items rendered inside the dropdown panel. */
  items?: ReactiveValue<MenuItemDescriptor[]>;
  /** Optional custom child elements rendered inside the dropdown panel. */
  children?: SeidrChild;
  /** Whether this entire menu or link is disabled. */
  disabled?: ReactiveValue<boolean>;
  /** Custom element props forwarded to the menu container element. */
  menuProps?: Partial<Omit<NavigationMenuMenuProps, "instance">>;
  /** Custom element props forwarded to the trigger button element. */
  triggerProps?: Partial<Omit<NavigationMenuTriggerProps, "instance" | "navigationMenuInstance" | "menuValue">>;
  /** Custom element props forwarded to the link element (for direct links). */
  linkProps?: Partial<Omit<NavigationMenuLinkProps, "navigationMenuInstance">>;
  /** Custom element props forwarded to the content dropdown element. */
  contentProps?: Partial<Omit<NavigationMenuContentProps, "instance">>;
}

/**
 * High-level options for Tier 1 NavigationMenu component.
 */
export interface NavigationMenuOptions<T extends keyof SeidrElementTagNameMap = "nav">
  extends UseNavigationMenuOptions {
  /** Underlying HTML tag for root container element. Defaults to "nav". */
  as?: T;
  /** Declarative list of navigation items / menus. */
  items?: ReactiveValue<NavigationMenuItemDescriptor[]>;
  /** Props forwarded to NavigationMenu.Root. */
  rootProps?: Omit<NavigationMenuRootProps<T>, "instance">;
  /** Props forwarded to NavigationMenu.List. */
  listProps?: Omit<NavigationMenuListProps<"ul">, "instance">;
  /** Direct children when composing manually. */
  children?: SeidrChild;
}

/**
 * High-level unified props for Tier 1 NavigationMenu component.
 */
export type NavigationMenuProps<T extends keyof SeidrElementTagNameMap = "nav"> = NavigationMenuOptions<T> &
  Omit<SeidrElementProps<T>, keyof NavigationMenuOptions<T>>;
