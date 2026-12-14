import {
  $,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_DRAWER, DATA_PART_FOOTER } from "../constants.js";
import type { DrawerFooterProps } from "./types.js";

/**
 * Footer container for Drawer action buttons.
 */
export function DrawerFooter<T extends keyof SeidrElementTagNameMap = "div">(
  props: DrawerFooterProps<T> = {} as DrawerFooterProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const { as = "div" as T, instance: drawer, dataComponent = DATA_COMPONENT_DRAWER, ...rest } = props;

  if (!drawer) {
    throw new SeidrError("DrawerFooter requires an instance coordinator");
  }

  return $(
    as,
    {
      dataComponent,
      dataPart: DATA_PART_FOOTER,
      ...drawer.dataset,
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
