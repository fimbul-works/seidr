import { isUndef } from "@fimbul-works/hvat";
import {
  $,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  Show,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_SEARCH, DATA_PART_INDICATOR } from "../constants.js";
import { toDataAttr } from "../utils/reactive.js";
import type { SearchIndicatorProps } from "./types.js";

/**
 * Visual indicator element displayed inside the Search component.
 * Displays `loadingComponent` while async queries are in flight, otherwise displays default children.
 */
export function SearchIndicator<T extends keyof SeidrElementTagNameMap = "span">(
  props: SearchIndicatorProps<T> = {} as SearchIndicatorProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "span" as T,
    instance: search,
    dataComponent = DATA_COMPONENT_SEARCH,
    loadingComponent,
    ...rest
  } = props;

  if (!search) {
    throw new SeidrError("SearchIndicator requires an instance coordinator");
  }

  const indicatorChild = !isUndef(loadingComponent)
    ? Show(
        search.isLoadingSuggestions,
        () => loadingComponent,
        () => children ?? null,
      )
    : children;

  return $(
    as,
    {
      ariaHidden: "true",
      dataComponent,
      dataPart: DATA_PART_INDICATOR,
      dataLoading: toDataAttr(search.isLoadingSuggestions),
      ...rest,
    } as SeidrElementProps<T>,
    indicatorChild,
  );
}
