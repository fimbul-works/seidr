import { type DerivedValue, type SeidrChild, type SeidrElementTagNameMap, SeidrError } from "@fimbul-works/seidr";
import { DATA_COMPONENT_SLIDER, DATA_PART_ERROR_MESSAGE } from "../constants.js";
import {
  FormControlErrorMessage,
  type FormControlErrorMessageProps,
} from "../form-control/form-control-error-message.js";
import type { SliderErrorMessageProps } from "./types.js";

/**
 * Accessible validation error message text for the slider.
 * Delegates to FormControlErrorMessage for reactive visibility (`Show(isInvalid)`) and ARIA registration.
 */
export function SliderErrorMessage<T extends keyof SeidrElementTagNameMap = "div">(
  props: SliderErrorMessageProps<T> = {} as SliderErrorMessageProps<T>,
  children?: SeidrChild,
): DerivedValue<SeidrElementTagNameMap[T] | null> {
  const {
    as = "div" as T,
    instance: slider,
    dataComponent = DATA_COMPONENT_SLIDER,
    dataPart = DATA_PART_ERROR_MESSAGE,
    ...rest
  } = props;

  if (!slider) {
    throw new SeidrError("SliderErrorMessage requires an instance coordinator");
  }

  return FormControlErrorMessage<T>(
    {
      ...rest,
      as,
      instance: slider.formControl,
      dataComponent,
      dataPart,
      dataOrientation: slider.orientation,
    } as FormControlErrorMessageProps<T>,
    children,
  );
}
