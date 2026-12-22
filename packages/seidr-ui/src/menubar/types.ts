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

export type MenubarOrientation = "horizontal" | "vertical";
export type MenubarFocusTarget = "first" | "last";

export interface MenubarMenuRegistration {
  value: string;
  getTriggerElement: () => HTMLElement | null;
  getContentElement?: () => HTMLElement | null;
  containsTarget?: (target: Node) => boolean;
  open: (autoFocus?: boolean | MenubarFocusTarget) => void;
  close: () => void;
  focusTrigger: () => void;
  isDisabled: () => boolean;
}

export interface UseMenubarOptions {
  /** Unique identifier for the menubar coordinator. */
  id?: ReactiveValue<string>;
  /** Custom data-component attribute prefix. Defaults to "Menubar". */
  dataComponent?: string;
  /** Controlled value of the currently open menu, or null when closed. */
  value?: ReactiveValue<string | null>;
  /** Default value of the menu that should be open when initially rendered. */
  defaultValue?: string | null;
  /** Event handler called when the active menu changes. */
  onValueChange?: (value: string | null) => void;
  /** When true, keyboard navigation loops from last item to first and vice versa. Defaults to true. */
  loop?: ReactiveValue<boolean>;
  /** The orientation of the menubar. Defaults to "horizontal". */
  orientation?: MenubarOrientation;
  /** When true, Alt key by itself focuses this menubar. Defaults to false. */
  focusOnAlt?: boolean;
  /** Whether to portal menu dropdowns by default. */
  portal?: boolean;
  /** Optional target element to portal the menu dropdowns into (e.g. `getDocument().body`). */
  portalTarget?: HTMLElement;
}

export interface UseMenubarResult {
  /** Unique identifier for the menubar instance. */
  id: ReactiveValue<string>;
  /** Custom data-component prefix. */
  dataComponent: string;
  /** Static or read-only observable value of the currently open menu, or null when none are open. */
  value: ReactiveValue<string | null>;
  /** Read-only observable value of the trigger that currently holds roving tabindex="0". */
  activeTrigger: ObservableValue<string | null>;
  /** Updates the currently active roving-tabindex trigger value. */
  setActiveTrigger: (menuValue: string | null) => void;
  /** Ensures activeTrigger points to an enabled menu when registrations or disabled states change. */
  reconcileActiveTrigger: () => void;
  /** Orientation of the menubar. */
  orientation: MenubarOrientation;
  /** Optional default portal toggle. */
  portal?: boolean;
  /** Optional target element to portal the menu dropdowns into. */
  portalTarget?: HTMLElement;
  /** Static or derived observable indicating whether any menu in the menubar is open. */
  isOpen: ReactiveValue<boolean>;
  /** Opens the specified menu and optionally focuses its first or last enabled item. */
  openMenu: (menuValue: string, autoFocus?: boolean | MenubarFocusTarget) => void;
  /** Closes any open menu. */
  closeMenu: () => void;
  /** Focuses and optionally opens the next enabled menu in sequence. */
  nextMenu: (open?: boolean, autoFocus?: boolean | MenubarFocusTarget) => void;
  /** Focuses and optionally opens the previous enabled menu in sequence. */
  prevMenu: (open?: boolean, autoFocus?: boolean | MenubarFocusTarget) => void;
  /** Focuses the first enabled menu trigger. */
  firstMenu: () => void;
  /** Focuses the last enabled menu trigger. */
  lastMenu: () => void;
  /** Registers a menu into the menubar coordinator and returns an unregister cleanup function. */
  registerMenu: (registration: MenubarMenuRegistration) => CleanupFunction;
  /** Keyboard handler attached to the MenubarRoot element. */
  handleRootKeyDown: (e: KeyboardEvent) => void;
  /** Ref to the root container element. */
  rootRef: Ref<HTMLElement>;
}

export interface CreateMenubarMenuOptions extends Omit<UseMenuOptions, "open" | "onOpenChange"> {
  /** Whether this top-level menu is disabled. */
  disabled?: ReactiveValue<boolean>;
}

export interface MenubarMenuInstance extends Omit<MenuInstance, "Trigger" | "Content" | "Portal"> {
  /** The unique value identifier for this specific menu. */
  menuValue: string;
  /** Pre-bound trigger helper wired to the parent menubar coordinator. */
  Trigger: <T extends keyof SeidrElementTagNameMap = "button">(
    props?: Omit<MenubarTriggerProps<T>, "instance" | "menubarInstance" | "menuValue">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  /** Pre-bound floating dropdown content helper with menubar horizontal switching and submenu awareness. */
  Content: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<MenubarContentProps<T>, "instance">,
    children?: SeidrChild,
  ) => DerivedValue<SeidrElementTagNameMap[T] | null>;
  /** Option A Portal helper for this menu's dropdown content. */
  Portal: (props?: MenubarPortalProps, children?: SeidrChild) => SeidrChild;
}

export interface MenubarInstance extends UseMenubarResult {
  /** Creates and binds an individual top-level menu inside the menubar. */
  createMenu: (menuValue: string, menuOptions?: CreateMenubarMenuOptions) => MenubarMenuInstance;

  /** Menubar root container factory. */
  Root: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<MenubarRootProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Menu container element factory. */
  Menu: <T extends keyof SeidrElementTagNameMap = "div">(
    props: Omit<MenubarMenuProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
}

// ---------------------------------------------------------------------------
// Subcomponent Options & Props
// ---------------------------------------------------------------------------

export interface MenubarRootOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  as?: T;
  dataComponent?: string;
  instance?: UseMenubarResult;
  children?: SeidrChild;
}
export type MenubarRootProps<T extends keyof SeidrElementTagNameMap = "div"> = MenubarRootOptions<T> &
  SeidrElementProps<T>;

export interface MenubarMenuOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  as?: T;
  value: string;
  dataComponent?: string;
  instance?: UseMenubarResult;
  menuInstance?: MenubarMenuInstance;
  children?: SeidrChild;
}
export type MenubarMenuProps<T extends keyof SeidrElementTagNameMap = "div"> = MenubarMenuOptions<T> &
  SeidrElementProps<T>;

export interface MenubarTriggerOptions<T extends keyof SeidrElementTagNameMap = "button">
  extends MenuTriggerOptions<T> {
  menubarInstance?: UseMenubarResult;
  menuValue?: string;
  children?: SeidrChild;
}
export type MenubarTriggerProps<T extends keyof SeidrElementTagNameMap = "button"> = MenubarTriggerOptions<T> &
  Omit<SeidrElementProps<T>, "disabled" | "type">;

export type MenubarContentOptions<T extends keyof SeidrElementTagNameMap = "div"> = MenuContentOptions<T>;
export type MenubarContentProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuContentProps<T>;
export type MenubarPortalProps = MenuPortalProps;

export type MenubarItemOptions<T extends keyof SeidrElementTagNameMap = "div"> = MenuItemOptions<T>;
export type MenubarItemProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuItemProps<T>;

export type MenubarCheckboxItemOptions<T extends keyof SeidrElementTagNameMap = "div"> = MenuCheckboxItemOptions<T>;
export type MenubarCheckboxItemProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuCheckboxItemProps<T>;

export type MenubarRadioGroupOptions<T extends keyof SeidrElementTagNameMap = "div"> = MenuRadioGroupOptions<T>;
export type MenubarRadioGroupProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuRadioGroupProps<T>;

export type MenubarRadioItemOptions<T extends keyof SeidrElementTagNameMap = "div"> = MenuRadioItemOptions<T>;
export type MenubarRadioItemProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuRadioItemProps<T>;

export type MenubarSubOptions<T extends keyof SeidrElementTagNameMap = "div"> = MenuSubOptions<T>;
export type MenubarSubProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuSubProps<T>;

export type MenubarSubTriggerOptions<T extends keyof SeidrElementTagNameMap = "div"> = MenuSubTriggerOptions<T>;
export type MenubarSubTriggerProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuSubTriggerProps<T>;

export type MenubarSubContentOptions<T extends keyof SeidrElementTagNameMap = "div"> = MenuSubContentOptions<T>;
export type MenubarSubContentProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuSubContentProps<T>;

export type MenubarSeparatorOptions<T extends keyof SeidrElementTagNameMap = "hr"> = MenuSeparatorOptions<T>;
export type MenubarSeparatorProps<T extends keyof SeidrElementTagNameMap = "hr"> = MenuSeparatorProps<T>;

export type MenubarGroupOptions<T extends keyof SeidrElementTagNameMap = "div"> = MenuGroupOptions<T>;
export type MenubarGroupProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuGroupProps<T>;

export type MenubarGroupLabelOptions<T extends keyof SeidrElementTagNameMap = "span"> = MenuGroupLabelOptions<T>;
export type MenubarGroupLabelProps<T extends keyof SeidrElementTagNameMap = "span"> = MenuGroupLabelProps<T>;

export type MenubarItemLabelOptions<T extends keyof SeidrElementTagNameMap = "span"> = MenuItemLabelOptions<T>;
export type MenubarItemLabelProps<T extends keyof SeidrElementTagNameMap = "span"> = MenuItemLabelProps<T>;

export type MenubarItemDescriptionOptions<T extends keyof SeidrElementTagNameMap = "span"> =
  MenuItemDescriptionOptions<T>;
export type MenubarItemDescriptionProps<T extends keyof SeidrElementTagNameMap = "span"> = MenuItemDescriptionProps<T>;

export type MenubarItemIndicatorOptions<T extends keyof SeidrElementTagNameMap = "span"> = MenuItemIndicatorOptions<T>;
export type MenubarItemIndicatorProps<T extends keyof SeidrElementTagNameMap = "span"> = MenuItemIndicatorProps<T>;

export type MenubarIconOptions<T extends keyof SeidrElementTagNameMap = "span"> = MenuIconOptions<T>;
export type MenubarIconProps<T extends keyof SeidrElementTagNameMap = "span"> = MenuIconProps<T>;

export type MenubarArrowProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuArrowProps<T>;

/**
 * High-level declarative descriptor for each menu in Tier 1 `Menubar`.
 */
export interface MenubarMenuDescriptor {
  /** Optional explicit key for reactive List reconciliation. */
  key?: string;
  /** Unique identifier for the menu. */
  value: string;
  /** Trigger content or element. */
  trigger: SeidrChild;
  /** Child menu items rendered inside the dropdown content. */
  items?: ReactiveValue<MenuItemDescriptor[]>;
  /** Optional custom child elements rendered inside the dropdown content. */
  children?: SeidrChild;
  /** Whether this entire menu is disabled. */
  disabled?: ReactiveValue<boolean>;
  /** Custom element props forwarded to the menu container element. */
  menuProps?: Partial<Omit<MenubarMenuProps<"div">, "instance" | "value">>;
  /** Custom element props forwarded to the trigger button element. */
  triggerProps?: Partial<Omit<MenubarTriggerProps<"button">, "instance" | "menubarInstance" | "menuValue">>;
  /** Custom element props forwarded to the content dropdown element. */
  contentProps?: Partial<Omit<MenubarContentProps<"div">, "instance">>;
  /** Custom element props forwarded to the portal when portaling is enabled. */
  portalProps?: MenubarPortalProps;
}

/**
 * High-level options for Tier 1 Menubar component.
 */
export interface MenubarOptions<T extends keyof SeidrElementTagNameMap = "div"> extends UseMenubarOptions {
  /** Underlying HTML tag for root container element. Defaults to "div". */
  as?: T;
  /** Declarative list of menus in the menubar. */
  menus?: ReactiveValue<MenubarMenuDescriptor[]>;
  /** Props passed to Menubar.Root. */
  rootProps?: Omit<MenubarRootProps<T>, "instance">;
  /** Props passed to each menu's Portal when portaling is enabled. */
  portalProps?: MenubarPortalProps;
  /** Direct children rendered inside the menubar root. */
  children?: SeidrChild;
}

/**
 * High-level unified props for Tier 1 Menubar component.
 */
export type MenubarProps<T extends keyof SeidrElementTagNameMap = "div"> = MenubarOptions<T> &
  Omit<SeidrElementProps<T>, keyof MenubarOptions<T>>;
