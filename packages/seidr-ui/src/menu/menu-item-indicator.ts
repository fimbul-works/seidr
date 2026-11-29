import {
  $,
  type DerivedValue,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  Show,
  wrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_MENU, DATA_PART_ITEM_INDICATOR } from "../constants.js";
import { mapReactive, orReactive } from "../utils/reactive.js";
import type { MenuItemIndicatorProps } from "./types.js";
import { isUndef } from "@fimbul-works/hvat";

/**
 * Visual indicator element (checkmark, dot, bullet) displayed when a checkbox
 * or radio menu item is checked or indeterminate (`"mixed"`).
 */
export function MenuItemIndicator<T extends keyof SeidrElementTagNameMap = "span">(
  props: MenuItemIndicatorProps<T> = {} as MenuItemIndicatorProps<T>,
  children?: SeidrChild,
): DerivedValue<SeidrElementTagNameMap[T] | null> {
  const {
    as = "span" as T,
    instance: menu,
    checked,
    forceMount = false,
    dataComponent = DATA_COMPONENT_MENU,
    ...rest
  } = props;

  if (!menu) {
    throw new SeidrError("MenuItemIndicator requires an instance coordinator");
  }

  const isChecked = !isUndef(checked) ? mapReactive(checked, (c) => c === true || c === "mixed") : true;
  const shouldShow = wrapValue(orReactive(forceMount, isChecked));

  const renderIndicator = (): SeidrElementTagNameMap[T] =>
    $(
      as,
      {
        ariaHidden: "true",
        dataComponent,
        dataPart: DATA_PART_ITEM_INDICATOR,
        ...rest,
      } as SeidrElementProps<T>,
      children,
    );

  return Show(shouldShow, renderIndicator) as DerivedValue<SeidrElementTagNameMap[T] | null>;
}
