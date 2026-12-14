import { type DerivedValue, type SeidrChild, type SeidrElementTagNameMap, SeidrError } from "@fimbul-works/seidr";
import { DATA_COMPONENT_PASSWORD_FIELD, DATA_PART_ERROR_MESSAGE } from "../constants.js";
import {
  FormControlErrorMessage,
  type FormControlErrorMessageProps,
} from "../form-control/form-control-error-message.js";
import type { PasswordFieldErrorMessageProps } from "./types.js";

/**
 * PasswordFieldErrorMessage subcomponent, conditionally rendered when validationState is "invalid".
 */
export function PasswordFieldErrorMessage<T extends keyof SeidrElementTagNameMap = "div">(
  props: PasswordFieldErrorMessageProps<T> = {} as PasswordFieldErrorMessageProps<T>,
  children?: SeidrChild,
): DerivedValue<SeidrElementTagNameMap[T] | null> {
  const {
    instance: pf,
    dataComponent = DATA_COMPONENT_PASSWORD_FIELD,
    dataPart = DATA_PART_ERROR_MESSAGE,
    ...rest
  } = props;

  if (!pf) {
    throw new SeidrError("PasswordFieldErrorMessage requires an instance coordinator");
  }

  return FormControlErrorMessage(
    {
      instance: pf.formControl,
      dataComponent,
      dataPart,
      ...rest,
    } as FormControlErrorMessageProps<T>,
    children,
  );
}
