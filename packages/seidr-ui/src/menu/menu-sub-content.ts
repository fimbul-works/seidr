import { type DerivedValue, type SeidrChild, type SeidrElementTagNameMap, SeidrError } from "@fimbul-works/seidr";
import { DATA_COMPONENT_MENU, DATA_PART_SUB_CONTENT } from "../constants.js";
import { type MenuPanelProps, renderMenuPanel } from "./menu-panel.js";
import type { MenuSubContentProps } from "./types.js";

/**
 * Floating submenu content panel (`role="menu"`).
 * Under Option A portal ownership, `MenuSubContent` never portals itself directly;
 * wrap it in `sub.Portal(...)` when portaling is desired.
 */
export function MenuSubContent<T extends keyof SeidrElementTagNameMap = "div">(
  props: MenuSubContentProps<T> = {} as MenuSubContentProps<T>,
  children?: SeidrChild,
): DerivedValue<SeidrElementTagNameMap[T] | null> {
  const { instance: menu, subInstance, ...panelProps } = props;

  const targetSub = subInstance ?? menu;

  if (!targetSub) {
    throw new SeidrError("MenuSubContent requires a subInstance or menu coordinator");
  }

  return renderMenuPanel<T>(
    {
      menu: targetSub,
      defaultDataComponent: DATA_COMPONENT_MENU,
      dataPart: DATA_PART_SUB_CONTENT,
      isSub: true,
    },
    panelProps as MenuPanelProps<T> & MenuSubContentProps<T>,
    children,
  );
}
