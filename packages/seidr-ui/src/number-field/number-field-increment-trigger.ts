import type { SeidrChild, SeidrElementTagNameMap } from "@fimbul-works/seidr";
import { DATA_PART_INCREMENT_TRIGGER } from "../constants.js";
import { renderNumberFieldTrigger } from "./number-field-trigger.js";
import type { NumberFieldIncrementTriggerProps } from "./types.js";

/**
 * NumberFieldIncrementTrigger is a button that increments the numeric field value by step.
 */
export function NumberFieldIncrementTrigger<T extends keyof SeidrElementTagNameMap = "button">(
  props: NumberFieldIncrementTriggerProps<T> = {} as NumberFieldIncrementTriggerProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  return renderNumberFieldTrigger<T>(
    {
      componentName: "NumberFieldIncrementTrigger",
      direction: 1,
      defaultDataPart: DATA_PART_INCREMENT_TRIGGER,
      defaultLabel: "+",
    },
    props,
    children,
  );
}
