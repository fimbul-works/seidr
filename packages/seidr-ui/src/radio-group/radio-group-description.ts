import { type SeidrChild, type SeidrElementTagNameMap, SeidrError } from "@fimbul-works/seidr";
import { DATA_COMPONENT_RADIO_GROUP } from "../constants.js";
import { FormControlDescription, type FormControlDescriptionProps } from "../form-control/form-control-description.js";
import type { UseRadioGroupResult } from "./types.js";

export interface RadioGroupDescriptionOptions<T extends keyof SeidrElementTagNameMap = "span"> {
  /**
   * The HTML element tag name to render.
   * @default "span"
   */
  as?: T;

  /**
   * Explicit radio group instance providing reactive state.
   */
  instance?: UseRadioGroupResult;
}

export type RadioGroupDescriptionProps<T extends keyof SeidrElementTagNameMap = "span"> = Omit<
  FormControlDescriptionProps<T>,
  "instance" | "as"
> &
  RadioGroupDescriptionOptions<T>;

/**
 * The description text or element giving additional information about the radio group.
 */
export function RadioGroupDescription<T extends keyof SeidrElementTagNameMap = "span">(
  props: RadioGroupDescriptionProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const { as = "span" as T, instance: rg, dataComponent = DATA_COMPONENT_RADIO_GROUP, ...rest } = props;

  if (!rg) {
    throw new SeidrError("RadioGroupDescription requires an instance coordinator");
  }

  return FormControlDescription(
    {
      as,
      instance: rg.formControl,
      dataComponent,
      ...rest,
    } as FormControlDescriptionProps<T>,
    children,
  );
}
