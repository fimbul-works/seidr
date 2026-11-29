import {
  $,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_NAVIGATION_MENU, DATA_PART_MENU } from "../constants.js";
import type { NavigationMenuMenuProps } from "./types.js";
import { resolveNavigationMenuChildren } from "./util.js";

/**
 * Top-level menu item container in a NavigationMenu (renders a <li> container).
 */
export function NavigationMenuMenu<T extends keyof SeidrElementTagNameMap = "li">(
  props: NavigationMenuMenuProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "li" as T,
    value,
    instance,
    dataComponent = DATA_COMPONENT_NAVIGATION_MENU,
    children: propsChildren,
    ...rest
  } = props;

  if (!instance) {
    throw new SeidrError("NavigationMenuMenu requires an instance coordinator");
  }

  if (!value) {
    throw new SeidrError("NavigationMenuMenu requires a unique 'value' prop");
  }

  return $(
    as,
    {
      role: "none",
      dataComponent,
      dataPart: DATA_PART_MENU,
      dataValue: value,
      ...rest,
    } as SeidrElementProps<T>,
    resolveNavigationMenuChildren(children, propsChildren),
  );
}
