import {
  $,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_TABS, DATA_PART_LIST } from "../constants.js";
import type { TabsListProps } from "./types.js";

/**
 * TabsList contains the tab triggers (role="tablist").
 */
export function TabsList<T extends keyof SeidrElementTagNameMap = "div">(
  props: TabsListProps<T> = {},
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance: tabs,
    dataComponent = DATA_COMPONENT_TABS,
    dataPart = DATA_PART_LIST,
    ...rest
  } = props;

  if (!tabs) {
    throw new SeidrError("TabsList requires an instance coordinator");
  }

  return $(
    as,
    {
      role: "tablist",
      ariaOrientation: tabs.orientation,
      ...tabs.dataset,
      dataComponent,
      dataPart,
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
