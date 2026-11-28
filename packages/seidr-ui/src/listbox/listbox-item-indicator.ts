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
import { DATA_COMPONENT_LISTBOX, DATA_PART_ITEM_INDICATOR } from "../constants.js";
import { orReactive } from "../utils/reactive.js";
import type { ListboxItemIndicatorProps } from "./types.js";

/**
 * Visual indicator element rendered when an item option is selected.
 */
export function ListboxItemIndicator<T extends keyof SeidrElementTagNameMap = "div">(
  props: ListboxItemIndicatorProps<T> = {} as ListboxItemIndicatorProps<T>,
  children?: SeidrChild,
): DerivedValue<SeidrElementTagNameMap[T] | null> {
  const { as = "div" as T, instance: item, forceMount, dataComponent = DATA_COMPONENT_LISTBOX, ...rest } = props;

  if (!item) {
    throw new SeidrError("ListboxItemIndicator requires an item instance");
  }

  const isVisible = wrapValue(orReactive(forceMount, item.isSelected));

  return Show(
    isVisible,
    () =>
      $(
        as,
        {
          dataComponent,
          dataPart: DATA_PART_ITEM_INDICATOR,
          ariaHidden: "true",
          ...item.dataset,
          ...rest,
        } as SeidrElementProps<T>,
        children ?? "✓",
      ) as SeidrElementTagNameMap[T],
  ) as DerivedValue<SeidrElementTagNameMap[T] | null>;
}
