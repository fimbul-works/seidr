import {
  $,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_NAVIGATION_MENU, DATA_PART_LIST } from "../constants.js";
import { composeEventHandlers } from "../utils/events.js";
import type { NavigationMenuListProps } from "./types.js";
import { resolveNavigationMenuChildren } from "./util.js";

/**
 * NavigationMenu list container factory (renders a <ul> with role="menubar").
 */
export function NavigationMenuList<T extends keyof SeidrElementTagNameMap = "ul">(
  props: NavigationMenuListProps<T> = {} as NavigationMenuListProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "ul" as T,
    instance,
    dataComponent = DATA_COMPONENT_NAVIGATION_MENU,
    onkeydown: userOnKeyDown,
    children: propsChildren,
    ...rest
  } = props;

  if (!instance) {
    throw new SeidrError("NavigationMenuList requires an instance coordinator");
  }

  const handleKeyDown = composeEventHandlers<KeyboardEvent>(
    userOnKeyDown,
    (e) => {
      instance.handleListKeyDown(e);
    },
    { checkDefaultPrevented: true },
  );

  return $(
    as,
    {
      role: "menubar",
      ariaOrientation: instance.orientation,
      dataOrientation: instance.orientation,
      dataComponent,
      dataPart: DATA_PART_LIST,
      onkeydown: handleKeyDown,
      ...rest,
    } as SeidrElementProps<T>,
    resolveNavigationMenuChildren(children, propsChildren),
  );
}
