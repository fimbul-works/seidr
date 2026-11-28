import {
  $,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_COMBOBOX, DATA_PART_ROOT } from "../constants.js";
import type { ComboboxRootProps } from "./types.js";

/**
 * Root container element for a Combobox widget.
 */
export function ComboboxRoot<T extends keyof SeidrElementTagNameMap = "div">(
  props: ComboboxRootProps<T> = {} as ComboboxRootProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance: combobox,
    dataComponent = DATA_COMPONENT_COMBOBOX,
    role = "group",
    id: customId,
    ...rest
  } = props;

  if (!combobox) {
    throw new SeidrError("ComboboxRoot requires an instance coordinator");
  }

  return $(
    as,
    {
      id: customId ?? combobox.id,
      role,
      dataComponent,
      dataPart: DATA_PART_ROOT,
      ...combobox.dataset,
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
