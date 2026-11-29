import type {
  ObservableValue,
  ReactiveValue,
  SeidrChild,
  SeidrElementProps,
  SeidrElementTagNameMap,
} from "@fimbul-works/seidr";
import type {
  MenuArrowOptions,
  MenuArrowProps,
  MenuCheckboxItemData,
  MenuCheckboxItemOptions,
  MenuCheckboxItemProps,
  MenuContentOptions,
  MenuContentProps,
  MenuGroupData,
  MenuGroupLabelOptions,
  MenuGroupLabelProps,
  MenuGroupOptions,
  MenuGroupProps,
  MenuIconOptions,
  MenuIconProps,
  MenuInstance,
  MenuItemData,
  MenuItemDescriptionOptions,
  MenuItemDescriptionProps,
  MenuItemDescriptor,
  MenuItemIndicatorOptions,
  MenuItemIndicatorProps,
  MenuItemLabelOptions,
  MenuItemLabelProps,
  MenuItemOptions,
  MenuItemProps,
  MenuItemRegistration,
  MenuLeafDescriptor,
  MenuListRenderOptions,
  MenuPortalProps,
  MenuRadioGroupData,
  MenuRadioGroupInstance,
  MenuRadioGroupOptions,
  MenuRadioGroupProps,
  MenuRadioItemDescriptor,
  MenuRadioItemOptions,
  MenuRadioItemProps,
  MenuRootOptions,
  MenuRootProps,
  MenuSeparatorData,
  MenuSeparatorOptions,
  MenuSeparatorProps,
  MenuSubContentOptions,
  MenuSubContentProps,
  MenuSubMenuData,
  MenuSubOptions,
  MenuSubProps,
  MenuSubTriggerOptions,
  MenuSubTriggerProps,
  UseMenuOptions,
  UseMenuRadioGroupOptions,
  UseMenuRadioGroupResult,
} from "../menu/types.js";
import type { AnchorRect } from "../popper/types.js";

export type ContextMenuItemRegistration = MenuItemRegistration;
export type ContextMenuItemDescriptor = MenuItemDescriptor;
export type ContextMenuItemData = MenuItemData;
export type ContextMenuCheckboxItemData = MenuCheckboxItemData;
export type ContextMenuRadioItemDescriptor = MenuRadioItemDescriptor;
export type ContextMenuRadioGroupData = MenuRadioGroupData;
export type ContextMenuSubMenuData = MenuSubMenuData;
export type ContextMenuSeparatorData = MenuSeparatorData;
export type ContextMenuGroupData = MenuGroupData;
export type ContextMenuLeafDescriptor = MenuLeafDescriptor;
export type ContextMenuListRenderOptions = MenuListRenderOptions;
export type UseContextMenuRadioGroupOptions = UseMenuRadioGroupOptions;
export type UseContextMenuRadioGroupResult = UseMenuRadioGroupResult;

export interface UseContextMenuOptions extends Omit<UseMenuOptions, "getAnchorRect"> {
  /** Optional custom anchor rect getter. */
  getAnchorRect?: (anchor?: HTMLElement) => AnchorRect | undefined;
}

export interface ContextMenuTriggerOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  /** Underlying HTML tag. Defaults to "div". */
  as?: T;
  /** Whether the context menu trigger is disabled. When disabled, standard browser context menus are permitted. */
  disabled?: ReactiveValue<boolean>;
  /** Coordinator instance created by `createContextMenu`. */
  instance?: ContextMenuInstance;
  /** Data component attribute override. Defaults to "ContextMenu". */
  dataComponent?: string;
}

export type ContextMenuTriggerProps<T extends keyof SeidrElementTagNameMap = "div"> = ContextMenuTriggerOptions<T> &
  Omit<SeidrElementProps<T>, keyof ContextMenuTriggerOptions<T>>;

export interface ContextMenuInstance extends Omit<MenuInstance, "Trigger"> {
  /** Read-only reactive coordinate rect for virtual popper anchor. */
  anchorRect: ObservableValue<AnchorRect>;
  /** Imperative setter for virtual anchor coordinates (updates popper position if open). */
  setAnchorRect: (rect: AnchorRect) => void;
  /** Context area trigger element helper. */
  Trigger: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<ContextMenuTriggerProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
}

export type ContextMenuRadioGroupInstance = MenuRadioGroupInstance;

export type ContextMenuPortalProps = MenuPortalProps;

export type ContextMenuRootOptions<T extends keyof SeidrElementTagNameMap = "div"> = MenuRootOptions<T>;
export type ContextMenuRootProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuRootProps<T>;

export type ContextMenuContentOptions<T extends keyof SeidrElementTagNameMap = "div"> = MenuContentOptions<T>;
export type ContextMenuContentProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuContentProps<T>;

export type ContextMenuItemOptions<T extends keyof SeidrElementTagNameMap = "div"> = MenuItemOptions<T>;
export type ContextMenuItemProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuItemProps<T>;

export type ContextMenuCheckboxItemOptions<T extends keyof SeidrElementTagNameMap = "div"> = MenuCheckboxItemOptions<T>;
export type ContextMenuCheckboxItemProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuCheckboxItemProps<T>;

export type ContextMenuRadioGroupOptions<T extends keyof SeidrElementTagNameMap = "div"> = MenuRadioGroupOptions<T>;
export type ContextMenuRadioGroupProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuRadioGroupProps<T>;

export type ContextMenuRadioItemOptions<T extends keyof SeidrElementTagNameMap = "div"> = MenuRadioItemOptions<T>;
export type ContextMenuRadioItemProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuRadioItemProps<T>;

export type ContextMenuSubOptions<T extends keyof SeidrElementTagNameMap = "div"> = MenuSubOptions<T>;
export type ContextMenuSubProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuSubProps<T>;

export type ContextMenuSubTriggerOptions<T extends keyof SeidrElementTagNameMap = "div"> = MenuSubTriggerOptions<T>;
export type ContextMenuSubTriggerProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuSubTriggerProps<T>;

export type ContextMenuSubContentOptions<T extends keyof SeidrElementTagNameMap = "div"> = MenuSubContentOptions<T>;
export type ContextMenuSubContentProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuSubContentProps<T>;

export type ContextMenuSeparatorOptions<T extends keyof SeidrElementTagNameMap = "hr"> = MenuSeparatorOptions<T>;
export type ContextMenuSeparatorProps<T extends keyof SeidrElementTagNameMap = "hr"> = MenuSeparatorProps<T>;

export type ContextMenuGroupOptions<T extends keyof SeidrElementTagNameMap = "div"> = MenuGroupOptions<T>;
export type ContextMenuGroupProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuGroupProps<T>;

export type ContextMenuGroupLabelOptions<T extends keyof SeidrElementTagNameMap = "span"> = MenuGroupLabelOptions<T>;
export type ContextMenuGroupLabelProps<T extends keyof SeidrElementTagNameMap = "span"> = MenuGroupLabelProps<T>;

export type ContextMenuItemLabelOptions<T extends keyof SeidrElementTagNameMap = "span"> = MenuItemLabelOptions<T>;
export type ContextMenuItemLabelProps<T extends keyof SeidrElementTagNameMap = "span"> = MenuItemLabelProps<T>;

export type ContextMenuItemDescriptionOptions<T extends keyof SeidrElementTagNameMap = "span"> =
  MenuItemDescriptionOptions<T>;
export type ContextMenuItemDescriptionProps<T extends keyof SeidrElementTagNameMap = "span"> =
  MenuItemDescriptionProps<T>;

export type ContextMenuItemIndicatorOptions<T extends keyof SeidrElementTagNameMap = "span"> =
  MenuItemIndicatorOptions<T>;
export type ContextMenuItemIndicatorProps<T extends keyof SeidrElementTagNameMap = "span"> = MenuItemIndicatorProps<T>;

export type ContextMenuIconOptions<T extends keyof SeidrElementTagNameMap = "span"> = MenuIconOptions<T>;
export type ContextMenuIconProps<T extends keyof SeidrElementTagNameMap = "span"> = MenuIconProps<T>;

export type ContextMenuArrowOptions<T extends keyof SeidrElementTagNameMap = "div"> = MenuArrowOptions<T>;
export type ContextMenuArrowProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuArrowProps<T>;

/**
 * High-level unified options for Tier 1 ContextMenu component.
 */
export interface ContextMenuOptions<T extends keyof SeidrElementTagNameMap = "div"> extends UseContextMenuOptions {
  /** Underlying HTML tag for root container element. Defaults to "div". */
  as?: T;
  /** Content or trigger target area element responding to right-click or long-press. */
  trigger?: SeidrChild;
  /** Whether the context menu trigger is disabled. */
  disabled?: ReactiveValue<boolean>;
  /** Declarative list of items or groups rendered dynamically inside the content. */
  items?: ReactiveValue<MenuItemDescriptor[]>;
  /** Props forwarded to the root element. */
  rootProps?: Omit<ContextMenuRootProps<T>, "instance">;
  /** Props forwarded to the trigger target area element. */
  triggerProps?: Omit<ContextMenuTriggerProps<"div">, "instance">;
  /** Props forwarded to the content dropdown element. */
  contentProps?: Omit<ContextMenuContentProps<"div">, "instance">;
  /** Props forwarded to ContextMenu.Portal when portaling is enabled. */
  portalProps?: ContextMenuPortalProps;
  /** Child elements or custom composition rendered inside the menu content. */
  children?: SeidrChild;
}

/**
 * High-level unified props for Tier 1 ContextMenu component.
 */
export type ContextMenuProps<T extends keyof SeidrElementTagNameMap = "div"> = ContextMenuOptions<T> &
  Omit<SeidrElementProps<T>, keyof ContextMenuOptions<T>>;
