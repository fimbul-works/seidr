import {
  $,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_MENUBAR, DATA_PART_MENU } from "../constants.js";
import { resolveMenuChildren } from "../menu/menu-panel.js";
import type { MenubarMenuProps } from "./types.js";

/**
 * Top-level menu container grouping a Menubar Trigger and Content dropdown.
 */
export function MenubarMenu<T extends keyof SeidrElementTagNameMap = "div">(
  props: MenubarMenuProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    value,
    instance: menubar,
    menuInstance: _menuInstance,
    dataComponent = DATA_COMPONENT_MENUBAR,
    children: propsChildren,
    ...rest
  } = props;

  if (!menubar) {
    throw new SeidrError("MenubarMenu requires an instance coordinator");
  }

  if (!value) {
    throw new SeidrError("MenubarMenu requires a unique 'value' prop");
  }

  return $(
    as,
    {
      dataComponent,
      dataPart: DATA_PART_MENU,
      dataValue: value,
      ...rest,
    } as SeidrElementProps<T>,
    resolveMenuChildren(children, propsChildren),
  );
}
