import {
  $,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_MENU, DATA_PART_RADIO_GROUP } from "../constants.js";
import { toDataAttr } from "../utils/reactive.js";
import type { MenuRadioGroupProps } from "./types.js";
import { useMenuRadioGroup } from "./use-menu.js";

/**
 * Radio group container within a Menu (`role="group"`).
 */
export function MenuRadioGroup<T extends keyof SeidrElementTagNameMap = "div">(
  props: MenuRadioGroupProps<T> = {} as MenuRadioGroupProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance: menu,
    dataComponent = DATA_COMPONENT_MENU,
    radioGroupInstance,
    value,
    defaultValue,
    onChange,
    disabled,
    ...rest
  } = props;

  if (!menu) {
    throw new SeidrError("MenuRadioGroup requires an instance coordinator");
  }

  const group =
    radioGroupInstance ??
    useMenuRadioGroup({
      value,
      defaultValue,
      onChange,
      disabled,
    });

  return $(
    as,
    {
      role: "group",
      dataComponent,
      dataPart: DATA_PART_RADIO_GROUP,
      dataDisabled: toDataAttr(group.isDisabled),
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
