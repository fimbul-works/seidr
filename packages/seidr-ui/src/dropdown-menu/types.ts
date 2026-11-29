import type { SeidrElementTagNameMap } from "@fimbul-works/seidr";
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
  MenuOptions,
  MenuPortalProps,
  MenuProps,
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
  MenuTriggerOptions,
  MenuTriggerProps,
  UseMenuOptions,
  UseMenuRadioGroupOptions,
  UseMenuRadioGroupResult,
  UseMenuResult,
} from "../menu/types.js";

export type DropdownMenuItemRegistration = MenuItemRegistration;
export type DropdownMenuItemDescriptor = MenuItemDescriptor;
export type DropdownMenuItemData = MenuItemData;
export type DropdownMenuCheckboxItemData = MenuCheckboxItemData;
export type DropdownMenuRadioItemDescriptor = MenuRadioItemDescriptor;
export type DropdownMenuRadioGroupData = MenuRadioGroupData;
export type DropdownMenuSubMenuData = MenuSubMenuData;
export type DropdownMenuSeparatorData = MenuSeparatorData;
export type DropdownMenuGroupData = MenuGroupData;
export type DropdownMenuLeafDescriptor = MenuLeafDescriptor;
export type DropdownMenuListRenderOptions = MenuListRenderOptions;

export type UseDropdownMenuOptions = UseMenuOptions;
export type UseDropdownMenuResult = UseMenuResult;
export type UseDropdownMenuRadioGroupOptions = UseMenuRadioGroupOptions;
export type UseDropdownMenuRadioGroupResult = UseMenuRadioGroupResult;

export type DropdownMenuInstance = MenuInstance;
export type DropdownMenuRadioGroupInstance = MenuRadioGroupInstance;

export type DropdownMenuRootOptions<T extends keyof SeidrElementTagNameMap = "div"> = MenuRootOptions<T>;
export type DropdownMenuRootProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuRootProps<T>;

export type DropdownMenuTriggerOptions<T extends keyof SeidrElementTagNameMap = "button"> = MenuTriggerOptions<T>;
export type DropdownMenuTriggerProps<T extends keyof SeidrElementTagNameMap = "button"> = MenuTriggerProps<T>;

export type DropdownMenuPortalProps = MenuPortalProps;

export type DropdownMenuContentOptions<T extends keyof SeidrElementTagNameMap = "div"> = MenuContentOptions<T>;
export type DropdownMenuContentProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuContentProps<T>;

export type DropdownMenuItemOptions<T extends keyof SeidrElementTagNameMap = "div"> = MenuItemOptions<T>;
export type DropdownMenuItemProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuItemProps<T>;

export type DropdownMenuCheckboxItemOptions<T extends keyof SeidrElementTagNameMap = "div"> =
  MenuCheckboxItemOptions<T>;
export type DropdownMenuCheckboxItemProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuCheckboxItemProps<T>;

export type DropdownMenuRadioGroupOptions<T extends keyof SeidrElementTagNameMap = "div"> = MenuRadioGroupOptions<T>;
export type DropdownMenuRadioGroupProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuRadioGroupProps<T>;

export type DropdownMenuRadioItemOptions<T extends keyof SeidrElementTagNameMap = "div"> = MenuRadioItemOptions<T>;
export type DropdownMenuRadioItemProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuRadioItemProps<T>;

export type DropdownMenuSubOptions<T extends keyof SeidrElementTagNameMap = "div"> = MenuSubOptions<T>;
export type DropdownMenuSubProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuSubProps<T>;

export type DropdownMenuSubTriggerOptions<T extends keyof SeidrElementTagNameMap = "div"> = MenuSubTriggerOptions<T>;
export type DropdownMenuSubTriggerProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuSubTriggerProps<T>;

export type DropdownMenuSubContentOptions<T extends keyof SeidrElementTagNameMap = "div"> = MenuSubContentOptions<T>;
export type DropdownMenuSubContentProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuSubContentProps<T>;

export type DropdownMenuSeparatorOptions<T extends keyof SeidrElementTagNameMap = "hr"> = MenuSeparatorOptions<T>;
export type DropdownMenuSeparatorProps<T extends keyof SeidrElementTagNameMap = "hr"> = MenuSeparatorProps<T>;

export type DropdownMenuGroupOptions<T extends keyof SeidrElementTagNameMap = "div"> = MenuGroupOptions<T>;
export type DropdownMenuGroupProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuGroupProps<T>;

export type DropdownMenuGroupLabelOptions<T extends keyof SeidrElementTagNameMap = "span"> = MenuGroupLabelOptions<T>;
export type DropdownMenuGroupLabelProps<T extends keyof SeidrElementTagNameMap = "span"> = MenuGroupLabelProps<T>;

export type DropdownMenuItemLabelOptions<T extends keyof SeidrElementTagNameMap = "span"> = MenuItemLabelOptions<T>;
export type DropdownMenuItemLabelProps<T extends keyof SeidrElementTagNameMap = "span"> = MenuItemLabelProps<T>;

export type DropdownMenuItemDescriptionOptions<T extends keyof SeidrElementTagNameMap = "span"> =
  MenuItemDescriptionOptions<T>;
export type DropdownMenuItemDescriptionProps<T extends keyof SeidrElementTagNameMap = "span"> =
  MenuItemDescriptionProps<T>;

export type DropdownMenuItemIndicatorOptions<T extends keyof SeidrElementTagNameMap = "span"> =
  MenuItemIndicatorOptions<T>;
export type DropdownMenuItemIndicatorProps<T extends keyof SeidrElementTagNameMap = "span"> = MenuItemIndicatorProps<T>;

export type DropdownMenuIconOptions<T extends keyof SeidrElementTagNameMap = "span"> = MenuIconOptions<T>;
export type DropdownMenuIconProps<T extends keyof SeidrElementTagNameMap = "span"> = MenuIconProps<T>;

export type DropdownMenuArrowOptions<T extends keyof SeidrElementTagNameMap = "div"> = MenuArrowOptions<T>;
export type DropdownMenuArrowProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuArrowProps<T>;

/**
 * High-level unified options for Tier 1 DropdownMenu component.
 */
export type DropdownMenuOptions<T extends keyof SeidrElementTagNameMap = "div"> = MenuOptions<T>;

/**
 * High-level unified props for Tier 1 DropdownMenu component.
 */
export type DropdownMenuProps<T extends keyof SeidrElementTagNameMap = "div"> = MenuProps<T>;
