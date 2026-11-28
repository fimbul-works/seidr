import { type SeidrChild, type SeidrElementTagNameMap, SeidrError } from "@fimbul-works/seidr";
import { DATA_COMPONENT_SLIDER, DATA_PART_DESCRIPTION } from "../constants.js";
import { FormControlDescription, type FormControlDescriptionProps } from "../form-control/form-control-description.js";
import type { SliderDescriptionProps } from "./types.js";

/**
 * Optional helper or description text for the slider.
 * Delegates to FormControlDescription for reactive ARIA registration.
 */
export function SliderDescription<T extends keyof SeidrElementTagNameMap = "div">(
  props: SliderDescriptionProps<T> = {} as SliderDescriptionProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance: slider,
    dataComponent = DATA_COMPONENT_SLIDER,
    dataPart = DATA_PART_DESCRIPTION,
    ...rest
  } = props;

  if (!slider) {
    throw new SeidrError("SliderDescription requires an instance coordinator");
  }

  return FormControlDescription<T>(
    {
      ...rest,
      as,
      instance: slider.formControl,
      dataComponent,
      dataPart,
      dataOrientation: slider.orientation,
    } as FormControlDescriptionProps<T>,
    children,
  );
}
