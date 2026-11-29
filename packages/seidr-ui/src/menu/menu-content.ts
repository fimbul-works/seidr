import { type DerivedValue, type SeidrChild, type SeidrElementTagNameMap, SeidrError } from "@fimbul-works/seidr";
import { DATA_COMPONENT_MENU, DATA_PART_CONTENT } from "../constants.js";
import { type MenuPanelProps, renderMenuPanel } from "./menu-panel.js";
import type { MenuContentProps } from "./types.js";

/**
 * Floating content container element for a Menu dropdown (`role="menu"`).
 * Under Option A portal ownership, `MenuContent` never portals itself directly;
 * wrap it in `instance.Portal(...)` when portaling is desired.
 */
export function MenuContent<T extends keyof SeidrElementTagNameMap = "div">(
  props: MenuContentProps<T> = {} as MenuContentProps<T>,
  children?: SeidrChild,
): DerivedValue<SeidrElementTagNameMap[T] | null> {
  const { instance: menu, items: _items, ...panelProps } = props;

  if (!menu) {
    throw new SeidrError("MenuContent requires an instance coordinator");
  }

  return renderMenuPanel<T>(
    {
      menu,
      defaultDataComponent: DATA_COMPONENT_MENU,
      dataPart: DATA_PART_CONTENT,
      isSub: false,
    },
    panelProps as MenuPanelProps<T> & MenuContentProps<T>,
    children,
  );
}
