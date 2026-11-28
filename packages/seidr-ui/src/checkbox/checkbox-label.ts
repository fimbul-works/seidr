import { type SeidrChild, type SeidrElementTagNameMap, SeidrError } from "@fimbul-works/seidr";
import { DATA_COMPONENT_CHECKBOX } from "../constants.js";
import { FormControlLabel, type FormControlLabelProps } from "../form-control/form-control-label.js";
import type { UseCheckboxResult } from "./types.js";

export type CheckboxLabelProps<T extends keyof SeidrElementTagNameMap = "label"> = Omit<
  FormControlLabelProps<T>,
  "instance"
> & {
  /** Explicit checkbox instance providing reactive state. */
  instance?: UseCheckboxResult;
};

/**
 * CheckboxLabel component.
 */
export function CheckboxLabel<T extends keyof SeidrElementTagNameMap = "label">(
  props: CheckboxLabelProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const { instance: cb, dataComponent = DATA_COMPONENT_CHECKBOX, ...rest } = props;

  if (!cb) {
    throw new SeidrError("CheckboxLabel requires an instance coordinator");
  }

  const { dataChecked, dataIndeterminate } = cb.dataset;

  return FormControlLabel(
    {
      instance: cb.formControl,
      dataChecked,
      dataIndeterminate,
      dataComponent,
      ...rest,
    } as FormControlLabelProps<T>,
    children,
  );
}
