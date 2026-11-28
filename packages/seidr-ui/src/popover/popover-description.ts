import {
  $,
  getComponentScope,
  onUnmounted,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_POPOVER, DATA_PART_DESCRIPTION } from "../constants.js";
import { deriveId } from "../utils/reactive.js";
import type { PopoverDescriptionProps } from "./types.js";

/**
 * An accessible description announced when the popover is open.
 */
export function PopoverDescription<T extends keyof SeidrElementTagNameMap = "p">(
  props: PopoverDescriptionProps<T> = {} as PopoverDescriptionProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const { as = "p" as T, instance: popover, dataComponent = DATA_COMPONENT_POPOVER, id: customId, ...rest } = props;

  if (!popover) {
    throw new SeidrError("PopoverDescription requires an instance coordinator");
  }

  const id = customId ?? deriveId(popover.id, "description");
  const unregister = popover.registerDescriptionId(id);
  if (getComponentScope()) {
    onUnmounted(unregister);
  }

  return $(
    as,
    {
      id,
      dataComponent,
      dataPart: DATA_PART_DESCRIPTION,
      ...popover.dataset,
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
