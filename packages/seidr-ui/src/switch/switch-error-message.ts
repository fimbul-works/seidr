import { type DerivedValue, type SeidrChild, type SeidrElementTagNameMap, SeidrError } from "@fimbul-works/seidr";
import { DATA_COMPONENT_SWITCH } from "../constants.js";
import {
  FormControlErrorMessage,
  type FormControlErrorMessageProps,
} from "../form-control/form-control-error-message.js";
import type { UseSwitchResult } from "./types.js";

export type SwitchErrorMessageProps<T extends keyof SeidrElementTagNameMap = "div"> = Omit<
  FormControlErrorMessageProps<T>,
  "instance"
> & {
  /** Explicit switch instance providing reactive state. */
  instance?: UseSwitchResult;
};

/**
 * SwitchErrorMessage component.
 */
export function SwitchErrorMessage<T extends keyof SeidrElementTagNameMap = "div">(
  props: SwitchErrorMessageProps<T>,
  children?: SeidrChild,
): DerivedValue<SeidrElementTagNameMap[T] | null> {
  const { instance: sw, dataComponent = DATA_COMPONENT_SWITCH, ...rest } = props;

  if (!sw) {
    throw new SeidrError("SwitchErrorMessage requires an instance coordinator");
  }

  return FormControlErrorMessage(
    {
      instance: sw.formControl,
      dataChecked: sw.dataset.dataChecked,
      dataComponent,
      ...rest,
    } as FormControlErrorMessageProps<T>,
    children,
  );
}
