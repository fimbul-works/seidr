import { type SeidrChild, type SeidrElementTagNameMap, SeidrError } from "@fimbul-works/seidr";
import { DATA_COMPONENT_PASSWORD_FIELD, DATA_PART_LABEL } from "../constants.js";
import { FormControlLabel, type FormControlLabelProps } from "../form-control/form-control-label.js";
import type { PasswordFieldLabelProps } from "./types.js";

/**
 * PasswordFieldLabel subcomponent linking to the password input element.
 */
export function PasswordFieldLabel<T extends keyof SeidrElementTagNameMap = "label">(
  props: PasswordFieldLabelProps<T> = {} as PasswordFieldLabelProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const { instance: pf, dataComponent = DATA_COMPONENT_PASSWORD_FIELD, dataPart = DATA_PART_LABEL, ...rest } = props;

  if (!pf) {
    throw new SeidrError("PasswordFieldLabel requires an instance coordinator");
  }

  return FormControlLabel(
    {
      instance: pf.formControl,
      dataComponent,
      dataPart,
      ...rest,
    } as FormControlLabelProps<T>,
    children,
  );
}
