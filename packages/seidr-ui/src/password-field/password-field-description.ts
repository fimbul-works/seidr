import { type SeidrChild, type SeidrElementTagNameMap, SeidrError } from "@fimbul-works/seidr";
import { DATA_COMPONENT_PASSWORD_FIELD, DATA_PART_DESCRIPTION } from "../constants.js";
import { FormControlDescription, type FormControlDescriptionProps } from "../form-control/form-control-description.js";
import type { PasswordFieldDescriptionProps } from "./types.js";

/**
 * PasswordFieldDescription subcomponent.
 */
export function PasswordFieldDescription<T extends keyof SeidrElementTagNameMap = "div">(
  props: PasswordFieldDescriptionProps<T> = {} as PasswordFieldDescriptionProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    instance: pf,
    dataComponent = DATA_COMPONENT_PASSWORD_FIELD,
    dataPart = DATA_PART_DESCRIPTION,
    ...rest
  } = props;

  if (!pf) {
    throw new SeidrError("PasswordFieldDescription requires an instance coordinator");
  }

  return FormControlDescription(
    {
      instance: pf.formControl,
      dataComponent,
      dataPart,
      ...rest,
    } as FormControlDescriptionProps<T>,
    children,
  );
}
