import { type ReactiveValue, type SeidrChild, type SeidrElementTagNameMap, SeidrError } from "@fimbul-works/seidr";
import { DATA_COMPONENT_SEGMENTED_CONTROL, DATA_PART_ITEM_LABEL } from "../constants.js";
import { RadioGroupItemLabel, type RadioGroupItemLabelProps } from "../radio-group/radio-group-item-label.js";
import type { UseSegmentedControlItemResult } from "./types.js";

export interface SegmentedControlItemLabelOptions<T extends keyof SeidrElementTagNameMap = "label"> {
  /**
   * The HTML element tag name to render.
   * @default "label"
   */
  as?: T;

  /**
   * Explicit segmented control item instance providing reactive state.
   */
  instance?: UseSegmentedControlItemResult;

  /**
   * The id of the input that this label is associated with.
   */
  htmlFor?: ReactiveValue<string>;
}

export type SegmentedControlItemLabelProps<T extends keyof SeidrElementTagNameMap = "label"> = Omit<
  RadioGroupItemLabelProps<T>,
  "instance" | "as" | "htmlFor"
> &
  SegmentedControlItemLabelOptions<T>;

/**
 * The accessible label associated with an individual segment option.
 */
export function SegmentedControlItemLabel<T extends keyof SeidrElementTagNameMap = "label">(
  props: SegmentedControlItemLabelProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "label" as T,
    instance: item,
    dataComponent = DATA_COMPONENT_SEGMENTED_CONTROL,
    dataPart = DATA_PART_ITEM_LABEL,
    ...rest
  } = props;

  if (!item) {
    throw new SeidrError("SegmentedControlItemLabel requires an instance coordinator");
  }

  return RadioGroupItemLabel(
    {
      as,
      instance: item,
      dataComponent,
      dataPart,
      ...rest,
    } as RadioGroupItemLabelProps<T>,
    children,
  );
}
