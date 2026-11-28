import {
  $,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_TOGGLE_GROUP, DATA_PART_ROOT } from "../constants.js";
import { toARIABool, toDataAttr } from "../utils/reactive.js";
import type { ToggleGroupRootProps } from "./types.js";

/**
 * Root container for a group of toggle buttons (role="group").
 */
export function ToggleGroupRoot<T extends keyof SeidrElementTagNameMap = "div">(
  props: ToggleGroupRootProps<T> = {},
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance: toggleGroup,
    dataComponent = DATA_COMPONENT_TOGGLE_GROUP,
    dataPart = DATA_PART_ROOT,
    ...rest
  } = props;

  if (!toggleGroup) {
    throw new SeidrError("ToggleGroupRoot requires an instance coordinator");
  }

  return $(
    as,
    {
      id: toggleGroup.id,
      role: "group",
      dataOrientation: toggleGroup.orientation,
      dataDisabled: toDataAttr(toggleGroup.isDisabled),
      ariaDisabled: toARIABool(toggleGroup.isDisabled),
      ...rest,
      dataComponent,
      dataPart,
    } as SeidrElementProps<T>,
    children,
  );
}
