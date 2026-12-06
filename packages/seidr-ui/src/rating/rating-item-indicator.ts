import { isUndef } from "@fimbul-works/hvat";
import {
  $,
  type DerivedValue,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_PART_ITEM_INDICATOR } from "../constants.js";
import type { RatingItemIndicatorProps, RatingItemState } from "./types.js";
import { resolveChildren } from "./util.js";

/**
 * Visual indicator element inside a RatingItem displaying full, half, or empty states.
 */
export function RatingItemIndicator<T extends keyof SeidrElementTagNameMap = "span">(
  props: RatingItemIndicatorProps<T> = {} as RatingItemIndicatorProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "span" as T,
    instance,
    itemValue = 1,
    dataComponent,
    dataPart = DATA_PART_ITEM_INDICATOR,
    fullIcon = "★",
    halfIcon = "⯨",
    emptyIcon = "☆",
    children: propsChildren,
    ...rest
  } = props;

  if (!instance) {
    throw new SeidrError("RatingItemIndicator requires an instance coordinator");
  }

  const state: DerivedValue<RatingItemState> = instance.getItemState(itemValue);
  const resolvedChildren = resolveChildren(children, propsChildren);

  const content: SeidrChild = !isUndef(resolvedChildren)
    ? resolvedChildren
    : state.as((s) => {
        if (s === "checked") return fullIcon;
        if (s === "half") return halfIcon;
        return emptyIcon;
      });

  return $(
    as,
    {
      ariaHidden: "true",
      ...instance.dataset,
      dataComponent: dataComponent ?? instance.dataComponent,
      dataPart,
      dataState: state,
      dataHighlighted: state.as((s) => (s !== "unchecked" ? "" : undefined)),
      dataHalf: state.as((s) => (s === "half" ? "" : undefined)),
      ...rest,
    } as SeidrElementProps<T>,
    content,
  );
}
