import { type SeidrElementProps, SeidrError } from "@fimbul-works/seidr";
import { DATA_COMPONENT_SEGMENTED_CONTROL, DATA_PART_ITEM_INPUT } from "../constants.js";
import { RadioGroupItemInput, type RadioGroupItemInputProps } from "../radio-group/radio-group-item-input.js";
import type { UseSegmentedControlItemResult } from "./types.js";

export interface SegmentedControlItemInputProps extends SeidrElementProps<"input"> {
  /**
   * Explicit segmented control item instance providing reactive state.
   */
  instance?: UseSegmentedControlItemResult;

  /**
   * Component identifier override for delegating components.
   */
  dataComponent?: string;

  /**
   * Part identifier override.
   */
  dataPart?: string;
}

/**
 * The native HTML radio input that is visually hidden.
 * Ensures full WAI-ARIA radio compliance and HTML form submission compatibility.
 */
export function SegmentedControlItemInput(props: SegmentedControlItemInputProps = {}): HTMLInputElement {
  const {
    instance: item,
    dataComponent = DATA_COMPONENT_SEGMENTED_CONTROL,
    dataPart = DATA_PART_ITEM_INPUT,
    ...rest
  } = props;

  if (!item) {
    throw new SeidrError("SegmentedControlItemInput requires an instance coordinator");
  }

  return RadioGroupItemInput({
    ...rest,
    instance: item,
    dataComponent,
    dataPart,
  } as RadioGroupItemInputProps);
}
