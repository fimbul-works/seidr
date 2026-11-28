import { type DerivedValue, type SeidrChild, type SeidrElementTagNameMap, SeidrError } from "@fimbul-works/seidr";
import { DATA_COMPONENT_CHECKBOX } from "../constants.js";
import {
  FormControlErrorMessage,
  type FormControlErrorMessageProps,
} from "../form-control/form-control-error-message.js";
import type { UseCheckboxResult } from "./types.js";

export type CheckboxErrorMessageProps<T extends keyof SeidrElementTagNameMap = "div"> = Omit<
  FormControlErrorMessageProps<T>,
  "instance"
> & {
  /** Explicit checkbox instance providing reactive state. */
  instance?: UseCheckboxResult;
};

/**
 * CheckboxErrorMessage component.
 */
export function CheckboxErrorMessage<T extends keyof SeidrElementTagNameMap = "div">(
  props: CheckboxErrorMessageProps<T>,
  children?: SeidrChild,
): DerivedValue<SeidrElementTagNameMap[T] | null> {
  const { instance: cb, dataComponent = DATA_COMPONENT_CHECKBOX, ...rest } = props;

  if (!cb) {
    throw new SeidrError("CheckboxErrorMessage requires an instance coordinator");
  }

  const { dataChecked, dataIndeterminate } = cb.dataset;

  return FormControlErrorMessage(
    {
      instance: cb.formControl,
      dataChecked,
      dataIndeterminate,
      dataComponent,
      ...rest,
    } as FormControlErrorMessageProps<T>,
    children,
  );
}
