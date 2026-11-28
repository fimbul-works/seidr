import { type DerivedValue, type SeidrChild, type SeidrElementTagNameMap, SeidrError } from "@fimbul-works/seidr";
import { DATA_PART_ERROR_MESSAGE } from "../constants.js";
import {
  FormControlErrorMessage,
  type FormControlErrorMessageProps,
} from "../form-control/form-control-error-message.js";
import type { RatingErrorMessageProps } from "./types.js";
import { resolveChildren } from "./util.js";

/**
 * Error message element displayed when the Rating form control is invalid.
 * Delegates to FormControlErrorMessage for reactive visibility (`Show(isInvalid)`) and ARIA registration.
 */
export function RatingErrorMessage<T extends keyof SeidrElementTagNameMap = "span">(
  props: RatingErrorMessageProps<T> = {} as RatingErrorMessageProps<T>,
  children?: SeidrChild,
): DerivedValue<SeidrElementTagNameMap[T] | null> {
  const {
    as = "span" as T,
    instance,
    dataComponent,
    dataPart = DATA_PART_ERROR_MESSAGE,
    children: propsChildren,
    ...rest
  } = props;

  if (!instance) {
    throw new SeidrError("RatingErrorMessage requires an instance coordinator");
  }

  return FormControlErrorMessage<T>(
    {
      role: "alert",
      ...rest,
      as,
      instance: instance.formControl,
      dataComponent: dataComponent ?? instance.dataComponent,
      dataPart,
      dataOrientation: instance.orientation,
    } as FormControlErrorMessageProps<T>,
    resolveChildren(children, propsChildren),
  );
}
