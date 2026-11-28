import { type DerivedValue, type SeidrChild, type SeidrElementTagNameMap, SeidrError } from "@fimbul-works/seidr";
import { DATA_COMPONENT_SEGMENTED_CONTROL } from "../constants.js";
import {
  FormControlErrorMessage,
  type FormControlErrorMessageProps,
} from "../form-control/form-control-error-message.js";
import type { UseSegmentedControlResult } from "./types.js";

export interface SegmentedControlErrorMessageOptions<T extends keyof SeidrElementTagNameMap = "span"> {
  /**
   * The HTML element tag name to render.
   * @default "span"
   */
  as?: T;

  /**
   * Explicit segmented control instance providing reactive state.
   */
  instance?: UseSegmentedControlResult;
}

export type SegmentedControlErrorMessageProps<T extends keyof SeidrElementTagNameMap = "span"> = Omit<
  FormControlErrorMessageProps<T>,
  "instance" | "as"
> &
  SegmentedControlErrorMessageOptions<T>;

/**
 * The error message displayed when the segmented control is in an invalid state.
 */
export function SegmentedControlErrorMessage<T extends keyof SeidrElementTagNameMap = "span">(
  props: SegmentedControlErrorMessageProps<T>,
  children?: SeidrChild,
): DerivedValue<SeidrElementTagNameMap[T] | null> {
  const { as = "span" as T, instance: sc, dataComponent = DATA_COMPONENT_SEGMENTED_CONTROL, ...rest } = props;

  if (!sc) {
    throw new SeidrError("SegmentedControlErrorMessage requires an instance coordinator");
  }

  return FormControlErrorMessage(
    {
      as,
      instance: sc.formControl,
      dataComponent,
      ...rest,
    } as FormControlErrorMessageProps<T>,
    children,
  );
}
