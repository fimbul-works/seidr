import { type DerivedValue, type SeidrChild, type SeidrElementTagNameMap, SeidrError } from "@fimbul-works/seidr";
import { DATA_COMPONENT_FILE_FIELD } from "../constants.js";
import {
  FormControlErrorMessage,
  type FormControlErrorMessageProps,
} from "../form-control/form-control-error-message.js";
import type { FileFieldErrorMessageProps } from "./types.js";
import { resolveChildren } from "./util.js";

/**
 * Error message element for the FileField component.
 */
export function FileFieldErrorMessage<T extends keyof SeidrElementTagNameMap = "span">(
  props: FileFieldErrorMessageProps<T> = {} as FileFieldErrorMessageProps<T>,
  children?: SeidrChild,
): DerivedValue<SeidrElementTagNameMap[T] | null> {
  const {
    as = "span" as T,
    instance,
    dataComponent = DATA_COMPONENT_FILE_FIELD,
    children: propsChildren,
    ...rest
  } = props;

  if (!instance) {
    throw new SeidrError("FileFieldErrorMessage requires an instance coordinator");
  }

  return FormControlErrorMessage<T>(
    {
      as,
      instance: instance.formControl,
      dataComponent,
      ...rest,
    } as FormControlErrorMessageProps<T>,
    resolveChildren(children, propsChildren),
  );
}
