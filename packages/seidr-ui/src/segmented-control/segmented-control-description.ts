import { type SeidrChild, type SeidrElementTagNameMap, SeidrError } from "@fimbul-works/seidr";
import { DATA_COMPONENT_SEGMENTED_CONTROL } from "../constants.js";
import { FormControlDescription, type FormControlDescriptionProps } from "../form-control/form-control-description.js";
import type { UseSegmentedControlResult } from "./types.js";

export interface SegmentedControlDescriptionOptions<T extends keyof SeidrElementTagNameMap = "span"> {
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

export type SegmentedControlDescriptionProps<T extends keyof SeidrElementTagNameMap = "span"> = Omit<
  FormControlDescriptionProps<T>,
  "instance" | "as"
> &
  SegmentedControlDescriptionOptions<T>;

/**
 * The description text or element giving additional information about the segmented control.
 */
export function SegmentedControlDescription<T extends keyof SeidrElementTagNameMap = "span">(
  props: SegmentedControlDescriptionProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const { as = "span" as T, instance: sc, dataComponent = DATA_COMPONENT_SEGMENTED_CONTROL, ...rest } = props;

  if (!sc) {
    throw new SeidrError("SegmentedControlDescription requires an instance coordinator");
  }

  return FormControlDescription(
    {
      as,
      instance: sc.formControl,
      dataComponent,
      ...rest,
    } as FormControlDescriptionProps<T>,
    children,
  );
}
