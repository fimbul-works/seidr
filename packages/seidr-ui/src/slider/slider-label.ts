import { type SeidrChild, type SeidrElementTagNameMap, SeidrError } from "@fimbul-works/seidr";
import { DATA_COMPONENT_SLIDER, DATA_PART_LABEL } from "../constants.js";
import { FormControlLabel, type FormControlLabelProps } from "../form-control/form-control-label.js";
import type { SliderLabelProps } from "./types.js";

/**
 * Accessible label component for the slider.
 * Delegates to FormControlLabel so `htmlFor` is only emitted when `as === "label"`.
 */
export function SliderLabel<T extends keyof SeidrElementTagNameMap = "label">(
  props: SliderLabelProps<T> = {} as SliderLabelProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "label" as T,
    instance: slider,
    dataComponent = DATA_COMPONENT_SLIDER,
    dataPart = DATA_PART_LABEL,
    ...rest
  } = props;

  if (!slider) {
    throw new SeidrError("SliderLabel requires an instance coordinator");
  }

  return FormControlLabel<T>(
    {
      ...rest,
      as,
      instance: slider.formControl,
      dataComponent,
      dataPart,
      dataOrientation: slider.orientation,
    } as FormControlLabelProps<T>,
    children,
  );
}
