import type { SeidrChild, SeidrElementTagNameMap } from "@fimbul-works/seidr";
import { DATA_PART_DECREMENT_TRIGGER } from "../constants.js";
import { renderNumberFieldTrigger } from "./number-field-trigger.js";
import type { NumberFieldDecrementTriggerProps } from "./types.js";

/**
 * NumberFieldDecrementTrigger is a button that decrements the numeric field value by step.
 */
export function NumberFieldDecrementTrigger<T extends keyof SeidrElementTagNameMap = "button">(
  props: NumberFieldDecrementTriggerProps<T> = {} as NumberFieldDecrementTriggerProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  return renderNumberFieldTrigger<T>(
    {
      componentName: "NumberFieldDecrementTrigger",
      direction: -1,
      defaultDataPart: DATA_PART_DECREMENT_TRIGGER,
      defaultLabel: "−",
    },
    props,
    children,
  );
}
