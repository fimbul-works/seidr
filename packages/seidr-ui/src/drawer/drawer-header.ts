import {
  $,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_DRAWER, DATA_PART_HEADER } from "../constants.js";
import type { DrawerHeaderProps } from "./types.js";

/**
 * Header container grouping DrawerTitle and DrawerDescription.
 */
export function DrawerHeader<T extends keyof SeidrElementTagNameMap = "div">(
  props: DrawerHeaderProps<T> = {} as DrawerHeaderProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const { as = "div" as T, instance: drawer, dataComponent = DATA_COMPONENT_DRAWER, ...rest } = props;

  if (!drawer) {
    throw new SeidrError("DrawerHeader requires an instance coordinator");
  }

  return $(
    as,
    {
      dataComponent,
      dataPart: DATA_PART_HEADER,
      ...drawer.dataset,
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
