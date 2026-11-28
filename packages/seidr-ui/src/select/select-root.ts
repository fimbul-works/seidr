import {
  $,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_SELECT, DATA_PART_ROOT } from "../constants.js";
import type { SelectRootProps } from "./types.js";

/**
 * Root container element for a Select component (`role="group"`).
 */
export function SelectRoot<T extends keyof SeidrElementTagNameMap = "div">(
  props: SelectRootProps<T> = {} as SelectRootProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance: select,
    role = "group",
    dataComponent = DATA_COMPONENT_SELECT,
    id: userId,
    ...rest
  } = props;

  if (!select) {
    throw new SeidrError("SelectRoot requires an instance coordinator");
  }

  return $(
    as,
    {
      id: userId ?? select.id,
      role,
      dataComponent,
      dataPart: DATA_PART_ROOT,
      ...select.dataset,
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
