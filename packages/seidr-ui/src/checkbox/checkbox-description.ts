import { type SeidrChild, type SeidrElementTagNameMap, SeidrError } from "@fimbul-works/seidr";
import { DATA_COMPONENT_CHECKBOX } from "../constants.js";
import { FormControlDescription, type FormControlDescriptionProps } from "../form-control/form-control-description.js";
import type { UseCheckboxResult } from "./types.js";

export type CheckboxDescriptionProps<T extends keyof SeidrElementTagNameMap = "div"> = Omit<
  FormControlDescriptionProps<T>,
  "instance"
> & {
  /** Explicit checkbox instance providing reactive state. */
  instance?: UseCheckboxResult;
};

/**
 * CheckboxDescription component.
 */
export function CheckboxDescription<T extends keyof SeidrElementTagNameMap = "div">(
  props: CheckboxDescriptionProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const { instance: cb, dataComponent = DATA_COMPONENT_CHECKBOX, ...rest } = props;

  if (!cb) {
    throw new SeidrError("CheckboxDescription requires an instance coordinator");
  }

  const { dataChecked, dataIndeterminate } = cb.dataset;

  return FormControlDescription(
    {
      instance: cb.formControl,
      dataChecked,
      dataIndeterminate,
      dataComponent,
      ...rest,
    } as FormControlDescriptionProps<T>,
    children,
  );
}
