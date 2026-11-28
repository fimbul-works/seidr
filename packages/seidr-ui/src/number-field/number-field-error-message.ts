import { type DerivedValue, type SeidrChild, type SeidrElementTagNameMap, SeidrError } from "@fimbul-works/seidr";
import { DATA_COMPONENT_NUMBER_FIELD, DATA_PART_ERROR_MESSAGE } from "../constants.js";
import {
  FormControlErrorMessage,
  type FormControlErrorMessageProps,
} from "../form-control/form-control-error-message.js";
import type { NumberFieldErrorMessageProps } from "./types.js";

/**
 * NumberFieldErrorMessage displays validation feedback when the number field is invalid.
 */
export function NumberFieldErrorMessage<T extends keyof SeidrElementTagNameMap = "div">(
  props: NumberFieldErrorMessageProps<T> = {} as NumberFieldErrorMessageProps<T>,
  children?: SeidrChild,
): DerivedValue<SeidrElementTagNameMap[T] | null> {
  const {
    instance: nf,
    dataComponent = DATA_COMPONENT_NUMBER_FIELD,
    dataPart = DATA_PART_ERROR_MESSAGE,
    ...rest
  } = props;

  if (!nf) {
    throw new SeidrError("NumberFieldErrorMessage requires an instance coordinator");
  }

  return FormControlErrorMessage(
    {
      instance: nf.formControl,
      dataComponent,
      dataPart,
      ...rest,
    } as FormControlErrorMessageProps<T>,
    children,
  );
}
