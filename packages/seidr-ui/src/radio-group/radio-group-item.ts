import {
  $,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_RADIO_GROUP, DATA_PART_ITEM } from "../constants.js";
import { composeEventHandlers } from "../utils/events.js";
import type { UseRadioGroupItemOptions, UseRadioGroupItemResult } from "./types.js";

export interface RadioGroupItemOptions<T extends keyof SeidrElementTagNameMap = "div">
  extends Partial<UseRadioGroupItemOptions> {
  /**
   * The HTML element tag name to render.
   * @default "div"
   */
  as?: T;

  /**
   * Explicit radio group item instance providing reactive state.
   */
  instance?: UseRadioGroupItemResult;

  /**
   * Component identifier override for delegating components.
   */
  dataComponent?: string;

  /**
   * Part identifier override.
   */
  dataPart?: string;
}

export type RadioGroupItemProps<T extends keyof SeidrElementTagNameMap = "div"> = RadioGroupItemOptions<T> &
  Omit<SeidrElementProps<T>, keyof RadioGroupItemOptions<T>>;

/**
 * RadioGroupItem is the container for a single radio option (role="group").
 */
export function RadioGroupItem<T extends keyof SeidrElementTagNameMap = "div">(
  props: RadioGroupItemProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance: item,
    value: _value,
    disabled: _disabled,
    id: customId,
    onpointerdown,
    dataComponent = DATA_COMPONENT_RADIO_GROUP,
    dataPart = DATA_PART_ITEM,
    ...rest
  } = props;

  if (!item) {
    throw new SeidrError("RadioGroupItem requires an instance coordinator");
  }

  const handlePointerDown = composeEventHandlers<PointerEvent>(
    onpointerdown,
    (e) => {
      // For consistency with native controls, prevent blur on pointerdown when already focused
      if (item.isFocused()) {
        e.preventDefault();
      }
    },
    { checkDefaultPrevented: true },
  );

  return $(
    as,
    {
      role: "group",
      id: customId ?? item.id,
      ...item.dataset,
      dataComponent,
      dataPart,
      ...rest,
      onpointerdown: handlePointerDown,
    } as SeidrElementProps<T>,
    children,
  );
}
