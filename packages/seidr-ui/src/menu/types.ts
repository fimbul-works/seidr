import type {
  CleanupFunction,
  DerivedValue,
  ObservableValue,
  ReactiveValue,
  Ref,
  SeidrChild,
  SeidrElementProps,
  SeidrElementTagNameMap,
  Value,
} from "@fimbul-works/seidr";
import type {
  FocusOutsideEvent,
  InteractOutsideEvent,
  PointerDownOutsideEvent,
} from "../hooks/use-interact-outside.js";
import type { AnchorRect, Placement, UsePopperResult } from "../popper/types.js";
import type { DisclosureDataSet } from "../utils/dataset.js";
import type { OverlayPortalProps } from "../utils/portal.js";

export type MenuOrientation = "horizontal" | "vertical";

export interface MenuItemRegistration {
  value: string;
  getElement: () => HTMLElement | null;
  isDisabled: () => boolean;
  getTextValue: () => string;
  select?: () => void;
  openSubmenu?: () => void;
  isSubmenuTrigger?: boolean;
}

export interface MenuItemData {
  type?: "item";
  /** Optional explicit key for reactive List reconciliation. */
  key?: string;
  /** Unique identifier for the menu item. */
  value: string;
  /** Display label or child content. */
  label?: SeidrChild;
  /** Optional secondary description text or elements. */
  description?: SeidrChild;
  /** Optional icon or leading element. */
  icon?: SeidrChild;
  /** Optional trailing content or child elements. */
  children?: SeidrChild;
  /** Whether this individual item is disabled. */
  disabled?: ReactiveValue<boolean>;
  /** Optional text representation for typeahead searches. */
  textValue?: ReactiveValue<string>;
  /** Whether the menu closes upon selecting this item. Defaults to menu's `closeOnSelect` (true). */
  closeOnSelect?: boolean;
  /** Callback fired when the item is activated. */
  onSelect?: () => void;
  /** Custom element props forwarded to the item element. */
  props?: Omit<MenuItemProps<"div">, "instance">;
}

export interface MenuCheckboxItemData {
  type: "checkbox";
  /** Optional explicit key for reactive List reconciliation. */
  key?: string;
  /** Unique identifier for the checkbox item. */
  value: string;
  /** Display label or child content. */
  label?: SeidrChild;
  /** Optional secondary description. */
  description?: SeidrChild;
  /** Controlled or uncontrolled checked state. */
  checked?: ReactiveValue<boolean | "mixed">;
  /** Default checked state. */
  defaultChecked?: boolean | "mixed";
  /** Callback fired when the checked state changes. */
  onChange?: (checked: boolean) => void;
  /** Whether this individual item is disabled. */
  disabled?: ReactiveValue<boolean>;
  /** Optional text representation for typeahead searches. */
  textValue?: ReactiveValue<string>;
  /** Whether the menu closes upon toggling this item. Defaults to false. */
  closeOnSelect?: boolean;
  /** Custom indicator element (e.g. checkmark). */
  indicator?: SeidrChild;
  /** Optional trailing content or child elements. */
  children?: SeidrChild;
  /** Callback fired when the item is activated. */
  onSelect?: () => void;
  /** Custom element props forwarded to the item element. */
  props?: Omit<MenuCheckboxItemProps<"div">, "instance">;
}

export interface MenuRadioItemDescriptor {
  /** Optional explicit key for reactive List reconciliation. */
  key?: string;
  /** Unique string value for this radio option. */
  value: string;
  /** Display label or child content. */
  label?: SeidrChild;
  /** Optional secondary description. */
  description?: SeidrChild;
  /** Whether this option is disabled. */
  disabled?: ReactiveValue<boolean>;
  /** Optional text representation for typeahead searches. */
  textValue?: ReactiveValue<string>;
  /** Whether the menu closes upon selecting this item. Defaults to false. */
  closeOnSelect?: boolean;
  /** Callback fired when the item is activated. */
  onSelect?: () => void;
  /** Custom indicator element (e.g. dot or checkmark). */
  indicator?: SeidrChild;
  /** Optional trailing content or child elements. */
  children?: SeidrChild;
  /** Custom element props forwarded to the radio item element. */
  props?: Omit<MenuRadioItemProps<"div">, "instance" | "radioGroupInstance">;
}

export interface MenuRadioGroupData {
  type: "radio-group";
  /** Optional stable key for reactive List reconciliation. */
  key?: string;
  /** Optional stable ID for the radio group. */
  id?: string;
  /** Controlled selected value for the radio group. */
  value?: ReactiveValue<string>;
  /** Default selected value when initially rendered. */
  defaultValue?: string;
  /** Callback fired when the selected value changes. */
  onChange?: (value: string) => void;
  /** Whether the entire radio group is disabled. */
  disabled?: ReactiveValue<boolean>;
  /** Optional accessible group label. */
  label?: SeidrChild;
  /** Child radio items (static array or reactive observable). */
  items: ReactiveValue<MenuRadioItemDescriptor[]>;
}

export type MenuLeafDescriptor = MenuItemData | MenuCheckboxItemData | MenuSeparatorData;

export interface MenuSubMenuData {
  type: "sub";
  /** Optional explicit key for reactive List reconciliation. */
  key?: string;
  /** Unique identifier for the submenu. */
  value: string;
  /** Display label or trigger content. */
  label?: SeidrChild;
  /** Whether this submenu trigger is disabled. */
  disabled?: ReactiveValue<boolean>;
  /** Optional text representation for typeahead searches. */
  textValue?: ReactiveValue<string>;
  /** Child menu items rendered inside the submenu content (static or reactive). */
  items: ReactiveValue<MenuItemDescriptor[]>;
}

export interface MenuSeparatorData {
  type: "separator";
  /** Optional stable key for reactive List reconciliation. */
  key?: string;
  /** Optional stable ID for the separator. */
  id?: string;
}

export interface MenuGroupData {
  type: "group";
  /** Optional stable key for reactive List reconciliation. */
  key?: string;
  /** Optional stable ID for the group. */
  id?: string;
  /** Optional accessible group label. */
  label?: SeidrChild;
  /** Child menu items inside this group (static or reactive). */
  items: ReactiveValue<MenuItemDescriptor[]>;
}

export type MenuItemDescriptor =
  | MenuItemData
  | MenuCheckboxItemData
  | MenuRadioGroupData
  | MenuSubMenuData
  | MenuSeparatorData
  | MenuGroupData;

export interface UseMenuOptions {
  /** Unique ID for the menu system. */
  id?: ReactiveValue<string>;
  /** Custom data-component attribute prefix. Defaults to "Menu". */
  dataComponent?: string;
  /** Controlled open state. */
  open?: ReactiveValue<boolean>;
  /** Default open state when initially rendered. */
  defaultOpen?: boolean;
  /** Event handler called when the open state changes. */
  onOpenChange?: (isOpen: boolean) => void;
  /** Floating placement for the menu content dropdown. Defaults to "bottom-start". */
  placement?: ReactiveValue<Placement>;
  /** Whether the menu should be modal (closing on outside interaction, hiding outside, and trapping focus). Defaults to true. */
  modal?: ReactiveValue<boolean>;
  /** Whether body scroll should be prevented when open. Defaults to false. */
  preventScroll?: ReactiveValue<boolean>;
  /** Force mounting the content in the DOM tree regardless of open state. */
  forceMount?: ReactiveValue<boolean>;
  /** Whether keyboard navigation loops around boundaries. Defaults to true. */
  loop?: ReactiveValue<boolean>;
  /** Whether an item closes the root menu on activation by default. Defaults to true. */
  closeOnSelect?: boolean;
  /** Reference to parent menu if this instance is a submenu. */
  parentMenu?: UseMenuResult | null;
  /** Custom function to determine virtual anchor boundaries for popper positioning. */
  getAnchorRect?: (anchor?: HTMLElement) => AnchorRect | undefined;
  /** Whether to portal menu content when using Tier-1 `Menu` or declarative submenus. */
  portal?: boolean;
  /** Optional target element to portal the menu content into (e.g. `getDocument().body`). */
  portalTarget?: HTMLElement;
}

export interface UseMenuResult {
  /** Unique ID of the menu. */
  id: ReactiveValue<string>;
  /** Reactive ID for the trigger element (updates when custom ID is registered). */
  triggerId: ObservableValue<string>;
  /** Reactive ID for the content element (updates when custom ID is registered). */
  contentId: ObservableValue<string>;
  /** Registered trigger ID (undefined when no trigger is mounted). */
  registeredTriggerId: ObservableValue<string | undefined>;
  /** Registered content ID (undefined when content is unmounted). */
  registeredContentId: ObservableValue<string | undefined>;
  /** Registers a mounted trigger element's ID and returns an unregister cleanup function. */
  registerTriggerId: (id: ReactiveValue<string>) => CleanupFunction;
  /** Registers a mounted content element's ID and returns an unregister cleanup function. */
  registerContentId: (id: ReactiveValue<string>) => CleanupFunction;
  /** Static or read-only reactive boolean indicating if the menu is open. */
  isOpen: ReactiveValue<boolean>;
  /** Semantic disclosure dataset attributes (`dataExpanded`, `dataClosed`). */
  dataset: DisclosureDataSet;
  /** Opens the menu. */
  open: () => void;
  /** Closes the menu. If recursively is true, also closes all ancestor parent menus. */
  close: (recursively?: boolean) => void;
  /** Toggles the open state of the menu. */
  toggle: () => void;
  /** Ref to the trigger activator element. */
  triggerRef: Ref<HTMLElement>;
  /** Ref to the content dropdown element. */
  contentRef: Ref<HTMLElement>;
  /** Popper positioning coordinator instance. */
  popper: UsePopperResult;
  /** Currently highlighted item key or null. */
  highlightedValue: Value<string | null>;
  /** Highlights and focuses a specific item key. */
  highlightItem: (val: string | null) => void;
  /** Highlights and focuses the first or last enabled item (scheduling cleanly if opening). */
  focusItem: (target: "first" | "last") => void;
  /** Registers a menu item with the coordinator for focus, keyboard, and typeahead tracking. */
  registerItem: (data: MenuItemRegistration) => CleanupFunction;
  /** Registers a child submenu instance. */
  registerSubmenu: (child: UseMenuResult) => CleanupFunction;
  /** Event handler for trigger clicks. */
  handleTriggerClick: (e: MouseEvent) => void;
  /** Event handler for trigger keydown events. */
  handleTriggerKeyDown: (e: KeyboardEvent) => void;
  /** Event handler for content container keydown events. */
  handleContentKeyDown: (e: KeyboardEvent) => void;
  /** Whether this menu instance is modal. */
  modal: ReactiveValue<boolean>;
  /** Whether body scroll should be prevented when open. */
  preventScroll: ReactiveValue<boolean>;
  /** Whether forceMount is active. */
  forceMount: ReactiveValue<boolean>;
  /** Default close-on-select behavior for standard MenuItem activations. */
  closeOnSelect: boolean;
  /** Optional default portal toggle. */
  portal?: boolean;
  /** Optional target element to portal the menu content into. */
  portalTarget?: HTMLElement;
  /** Checks whether a DOM node is inside this menu's trigger, content, or any nested submenu. */
  containsNode: (target: Node) => boolean;
  /** Whether keyboard loop navigation is active. */
  loop: ReactiveValue<boolean>;
  /** Parent menu instance if this is a submenu. */
  parentMenu: UseMenuResult | null;
  /** Root-most menu instance in this menu tree hierarchy. */
  rootMenu: UseMenuResult;
}

export interface UseMenuRadioGroupOptions {
  /** Controlled selected value. */
  value?: ReactiveValue<string>;
  /** Default selected value when initially rendered (uncontrolled). */
  defaultValue?: string;
  /** Event handler called when the selected value changes. */
  onChange?: (value: string) => void;
  /** Whether the entire radio group is disabled. */
  disabled?: ReactiveValue<boolean>;
}

export interface UseMenuRadioGroupResult {
  /** Static or read-only observable of the currently selected string value. */
  value: ReactiveValue<string>;
  /** Sets the currently selected value. */
  setSelectedValue: (val: string) => void;
  /** Returns a static or derived observable boolean indicating if the given value is selected. */
  isSelected: (val: string) => boolean | DerivedValue<boolean>;
  /** Whether the radio group is disabled. */
  isDisabled: ReactiveValue<boolean>;
}

export interface MenuRadioGroupInstance extends UseMenuRadioGroupResult {
  Root: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<MenuRadioGroupProps<T>, "instance" | "radioGroupInstance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Item: <T extends keyof SeidrElementTagNameMap = "div">(
    props: Omit<MenuRadioItemProps<T>, "instance" | "radioGroupInstance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  RadioItem: <T extends keyof SeidrElementTagNameMap = "div">(
    props: Omit<MenuRadioItemProps<T>, "instance" | "radioGroupInstance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
}

// ---------------------------------------------------------------------------
// Subcomponent Options & Props
// ---------------------------------------------------------------------------

export interface MenuRootOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  as?: T;
  dataComponent?: string;
  instance?: UseMenuResult;
}
export type MenuRootProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuRootOptions<T> & SeidrElementProps<T>;

export interface MenuTriggerOptions<T extends keyof SeidrElementTagNameMap = "button"> {
  as?: T;
  type?: "button" | "submit" | "reset";
  disabled?: ReactiveValue<boolean>;
  dataComponent?: string;
  instance?: UseMenuResult;
}
export type MenuTriggerProps<T extends keyof SeidrElementTagNameMap = "button"> = MenuTriggerOptions<T> &
  Omit<SeidrElementProps<T>, "disabled" | "type">;

export interface MenuPanelBehaviorOptions {
  /** Force mounting this panel regardless of open state. */
  forceMount?: ReactiveValue<boolean>;
  /** Event handler called when focus moves into the menu on mount. */
  onOpenAutoFocus?: (event: Event) => void;
  /** Event handler called when focus moves back on unmount. */
  onCloseAutoFocus?: (event: Event) => void;
  /** Event handler called when the Escape key is pressed. */
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  /** Event handler called when a pointer down event occurs outside the menu. */
  onPointerDownOutside?: (event: PointerDownOutsideEvent) => void;
  /** Event handler called when focus moves outside the menu. */
  onFocusOutside?: (event: FocusOutsideEvent) => void;
  /** Event handler called when an interaction occurs outside the menu. */
  onInteractOutside?: (event: InteractOutsideEvent) => void;
}

export interface MenuContentOptions<T extends keyof SeidrElementTagNameMap = "div"> extends MenuPanelBehaviorOptions {
  as?: T;
  dataComponent?: string;
  /** Optional dynamic items rendered inside this content via menu.List. */
  items?: ReactiveValue<MenuItemDescriptor[]>;
  instance?: UseMenuResult;
}
export type MenuContentProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuContentOptions<T> &
  SeidrElementProps<T>;

export interface MenuPortalProps extends OverlayPortalProps {
  /** Alias for `target` / `mount`. */
  portalTarget?: HTMLElement;
  instance?: UseMenuResult;
  subInstance?: UseMenuResult;
}

export interface MenuItemOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  as?: T;
  dataComponent?: string;
  value?: string;
  disabled?: ReactiveValue<boolean>;
  textValue?: ReactiveValue<string | undefined>;
  closeOnSelect?: boolean;
  onSelect?: () => void;
  children?: SeidrChild;
  instance?: UseMenuResult;
}
export type MenuItemProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuItemOptions<T> &
  Omit<SeidrElementProps<T>, "disabled">;

export interface MenuCheckboxItemOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  as?: T;
  dataComponent?: string;
  value?: string;
  checked?: ReactiveValue<boolean | "mixed">;
  defaultChecked?: boolean | "mixed";
  onChange?: (checked: boolean) => void;
  disabled?: ReactiveValue<boolean>;
  textValue?: ReactiveValue<string | undefined>;
  closeOnSelect?: boolean;
  onSelect?: () => void;
  children?: SeidrChild;
  instance?: UseMenuResult;
}
export type MenuCheckboxItemProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuCheckboxItemOptions<T> &
  Omit<SeidrElementProps<T>, "disabled" | "checked" | "onChange">;

export interface MenuRadioGroupOptions<T extends keyof SeidrElementTagNameMap = "div">
  extends UseMenuRadioGroupOptions {
  as?: T;
  dataComponent?: string;
  instance?: UseMenuResult;
  radioGroupInstance?: UseMenuRadioGroupResult;
}
export type MenuRadioGroupProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuRadioGroupOptions<T> &
  Omit<SeidrElementProps<T>, "disabled" | "onChange">;

export interface MenuRadioItemOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  as?: T;
  dataComponent?: string;
  value: string;
  disabled?: ReactiveValue<boolean>;
  textValue?: ReactiveValue<string | undefined>;
  closeOnSelect?: boolean;
  onSelect?: () => void;
  children?: SeidrChild;
  instance?: UseMenuResult;
  radioGroupInstance?: UseMenuRadioGroupResult;
}
export type MenuRadioItemProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuRadioItemOptions<T> &
  Omit<SeidrElementProps<T>, "disabled">;

export interface MenuSubOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  as?: T;
  dataComponent?: string;
  instance?: UseMenuResult;
  subInstance?: UseMenuResult;
}
export type MenuSubProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuSubOptions<T> & SeidrElementProps<T>;

export interface MenuSubTriggerOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  as?: T;
  dataComponent?: string;
  value?: string;
  disabled?: ReactiveValue<boolean>;
  textValue?: ReactiveValue<string | undefined>;
  children?: SeidrChild;
  instance?: UseMenuResult;
  subInstance?: UseMenuResult;
}
export type MenuSubTriggerProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuSubTriggerOptions<T> &
  Omit<SeidrElementProps<T>, "disabled">;

export interface MenuSubContentOptions<T extends keyof SeidrElementTagNameMap = "div">
  extends MenuPanelBehaviorOptions {
  as?: T;
  dataComponent?: string;
  instance?: UseMenuResult;
  subInstance?: UseMenuResult;
}
export type MenuSubContentProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuSubContentOptions<T> &
  SeidrElementProps<T>;

export interface MenuSeparatorOptions<T extends keyof SeidrElementTagNameMap = "hr"> {
  as?: T;
  dataComponent?: string;
  instance?: UseMenuResult;
}
export type MenuSeparatorProps<T extends keyof SeidrElementTagNameMap = "hr"> = MenuSeparatorOptions<T> &
  SeidrElementProps<T>;

export interface MenuGroupOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  as?: T;
  dataComponent?: string;
  instance?: UseMenuResult;
}
export type MenuGroupProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuGroupOptions<T> & SeidrElementProps<T>;

export interface MenuGroupLabelOptions<T extends keyof SeidrElementTagNameMap = "span"> {
  as?: T;
  dataComponent?: string;
  instance?: UseMenuResult;
}
export type MenuGroupLabelProps<T extends keyof SeidrElementTagNameMap = "span"> = MenuGroupLabelOptions<T> &
  SeidrElementProps<T>;

export interface MenuItemLabelOptions<T extends keyof SeidrElementTagNameMap = "span"> {
  as?: T;
  dataComponent?: string;
  instance?: UseMenuResult;
}
export type MenuItemLabelProps<T extends keyof SeidrElementTagNameMap = "span"> = MenuItemLabelOptions<T> &
  SeidrElementProps<T>;

export interface MenuItemDescriptionOptions<T extends keyof SeidrElementTagNameMap = "span"> {
  as?: T;
  dataComponent?: string;
  instance?: UseMenuResult;
}
export type MenuItemDescriptionProps<T extends keyof SeidrElementTagNameMap = "span"> = MenuItemDescriptionOptions<T> &
  SeidrElementProps<T>;

export interface MenuItemIndicatorOptions<T extends keyof SeidrElementTagNameMap = "span"> {
  as?: T;
  dataComponent?: string;
  forceMount?: ReactiveValue<boolean>;
  checked?: ReactiveValue<boolean | "mixed">;
  instance?: UseMenuResult;
}
export type MenuItemIndicatorProps<T extends keyof SeidrElementTagNameMap = "span"> = MenuItemIndicatorOptions<T> &
  SeidrElementProps<T>;

export interface MenuIconOptions<T extends keyof SeidrElementTagNameMap = "span"> {
  as?: T;
  dataComponent?: string;
  instance?: UseMenuResult;
}
export type MenuIconProps<T extends keyof SeidrElementTagNameMap = "span"> = MenuIconOptions<T> & SeidrElementProps<T>;

export interface MenuArrowOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  as?: T;
  dataComponent?: string;
  size?: number;
  instance?: UseMenuResult;
}
export type MenuArrowProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuArrowOptions<T> & SeidrElementProps<T>;

export interface MenuListRenderOptions {
  renderItem?: (itemVal: ObservableValue<MenuItemDescriptor>, key: string, instance: MenuInstance) => SeidrChild;
  itemProps?: Partial<Omit<MenuItemProps<"div">, "instance">>;
}

// ---------------------------------------------------------------------------
// Coordinator & All-In-One Interfaces
// ---------------------------------------------------------------------------

export interface MenuInstance extends UseMenuResult {
  Root: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<MenuRootProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Trigger: <T extends keyof SeidrElementTagNameMap = "button">(
    props?: Omit<MenuTriggerProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Portal: (props?: MenuPortalProps, children?: SeidrChild) => SeidrChild;
  Content: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<MenuContentProps<T>, "instance">,
    children?: SeidrChild,
  ) => DerivedValue<SeidrElementTagNameMap[T] | null>;
  Item: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<MenuItemProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  CheckboxItem: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<MenuCheckboxItemProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  createRadioGroup: (options?: UseMenuRadioGroupOptions) => MenuRadioGroupInstance;
  createSub: (options?: Omit<UseMenuOptions, "parentMenu">) => MenuInstance;
  Sub: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<MenuSubProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  SubTrigger: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<MenuSubTriggerProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  SubContent: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<MenuSubContentProps<T>, "instance">,
    children?: SeidrChild,
  ) => DerivedValue<SeidrElementTagNameMap[T] | null>;
  Separator: <T extends keyof SeidrElementTagNameMap = "hr">(
    props?: Omit<MenuSeparatorProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Group: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<MenuGroupProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  GroupLabel: <T extends keyof SeidrElementTagNameMap = "span">(
    props?: Omit<MenuGroupLabelProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  ItemLabel: <T extends keyof SeidrElementTagNameMap = "span">(
    props?: Omit<MenuItemLabelProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  ItemDescription: <T extends keyof SeidrElementTagNameMap = "span">(
    props?: Omit<MenuItemDescriptionProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  ItemIndicator: <T extends keyof SeidrElementTagNameMap = "span">(
    props?: Omit<MenuItemIndicatorProps<T>, "instance">,
    children?: SeidrChild,
  ) => DerivedValue<SeidrElementTagNameMap[T] | null>;
  Icon: <T extends keyof SeidrElementTagNameMap = "span">(
    props?: Omit<MenuIconProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Arrow: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<MenuArrowProps<T>, "instance">,
  ) => SeidrElementTagNameMap[T];
  List: (items: ReactiveValue<MenuItemDescriptor[]>, options?: MenuListRenderOptions) => SeidrChild;
}

export interface MenuOptions<T extends keyof SeidrElementTagNameMap = "div"> extends UseMenuOptions {
  /** Polymorphic tag name for the root element. Defaults to "div". */
  as?: T;
  /** Trigger content or element. */
  trigger?: SeidrChild;
  /** Declarative array or reactive observable of menu item descriptors. */
  items?: ReactiveValue<MenuItemDescriptor[]>;
  /** Props passed to Menu.Root. */
  rootProps?: Omit<MenuRootProps<T>, "instance">;
  /** Props passed to Menu.Trigger. */
  triggerProps?: Omit<MenuTriggerProps<"button">, "instance">;
  /** Props passed to Menu.Content. */
  contentProps?: Omit<MenuContentProps<"div">, "instance">;
  /** Props passed to Menu.Portal when portaling is enabled. */
  portalProps?: MenuPortalProps;
  /** Children elements rendered directly inside Menu.Content. */
  children?: SeidrChild;
}

export type MenuProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuOptions<T> &
  Omit<SeidrElementProps<T>, keyof MenuOptions<T>>;
