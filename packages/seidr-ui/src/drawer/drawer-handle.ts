import {
  $,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_DRAWER, DATA_PART_HANDLE } from "../constants.js";
import type { DrawerHandleProps } from "./types.js";

/**
 * Decorative drag/edge handle indicator inside DrawerContent.
 */
export function DrawerHandle<T extends keyof SeidrElementTagNameMap = "div">(
  props: DrawerHandleProps<T> = {} as DrawerHandleProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const { as = "div" as T, instance: drawer, dataComponent = DATA_COMPONENT_DRAWER, ...rest } = props;

  if (!drawer) {
    throw new SeidrError("DrawerHandle requires an instance coordinator");
  }

  return $(
    as,
    {
      ariaHidden: "true",
      dataComponent,
      dataPart: DATA_PART_HANDLE,
      ...drawer.dataset,
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
