import { type SeidrChild, type SeidrElementTagNameMap, SeidrError } from "@fimbul-works/seidr";
import { DATA_COMPONENT_SWITCH } from "../constants.js";
import { FormControlDescription, type FormControlDescriptionProps } from "../form-control/form-control-description.js";
import type { UseSwitchResult } from "./types.js";

export type SwitchDescriptionProps<T extends keyof SeidrElementTagNameMap = "div"> = Omit<
  FormControlDescriptionProps<T>,
  "instance"
> & {
  /** Explicit switch instance providing reactive state. */
  instance?: UseSwitchResult;
};

/**
 * SwitchDescription component.
 */
export function SwitchDescription<T extends keyof SeidrElementTagNameMap = "div">(
  props: SwitchDescriptionProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const { instance: sw, dataComponent = DATA_COMPONENT_SWITCH, ...rest } = props;

  if (!sw) {
    throw new SeidrError("SwitchDescription requires an instance coordinator");
  }

  return FormControlDescription(
    {
      instance: sw.formControl,
      dataChecked: sw.dataset.dataChecked,
      dataComponent,
      ...rest,
    } as FormControlDescriptionProps<T>,
    children,
  );
}
