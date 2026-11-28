import { type SeidrChild, type SeidrElementTagNameMap, SeidrError } from "@fimbul-works/seidr";
import { DATA_COMPONENT_SWITCH } from "../constants.js";
import { FormControlLabel, type FormControlLabelProps } from "../form-control/form-control-label.js";
import type { UseSwitchResult } from "./types.js";

export type SwitchLabelProps<T extends keyof SeidrElementTagNameMap = "label"> = Omit<
  FormControlLabelProps<T>,
  "instance"
> & {
  /** Explicit switch instance providing reactive state. */
  instance?: UseSwitchResult;
};

/**
 * SwitchLabel component.
 */
export function SwitchLabel<T extends keyof SeidrElementTagNameMap = "label">(
  props: SwitchLabelProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const { instance: sw, dataComponent = DATA_COMPONENT_SWITCH, ...rest } = props;

  if (!sw) {
    throw new SeidrError("SwitchLabel requires an instance coordinator");
  }

  return FormControlLabel(
    {
      instance: sw.formControl,
      dataChecked: sw.dataset.dataChecked,
      dataComponent,
      ...rest,
    } as FormControlLabelProps<T>,
    children,
  );
}
