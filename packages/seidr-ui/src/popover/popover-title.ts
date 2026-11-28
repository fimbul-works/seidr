import {
  $,
  getComponentScope,
  onUnmounted,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_POPOVER, DATA_PART_TITLE } from "../constants.js";
import { deriveId } from "../utils/reactive.js";
import type { PopoverTitleProps } from "./types.js";

/**
 * An accessible title announced when the popover is open.
 */
export function PopoverTitle<T extends keyof SeidrElementTagNameMap = "h2">(
  props: PopoverTitleProps<T> = {} as PopoverTitleProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const { as = "h2" as T, instance: popover, dataComponent = DATA_COMPONENT_POPOVER, id: customId, ...rest } = props;

  if (!popover) {
    throw new SeidrError("PopoverTitle requires an instance coordinator");
  }

  const id = customId ?? deriveId(popover.id, "title");
  const unregister = popover.registerTitleId(id);
  if (getComponentScope()) {
    onUnmounted(unregister);
  }

  return $(
    as,
    {
      id,
      dataComponent,
      dataPart: DATA_PART_TITLE,
      ...popover.dataset,
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
