import { type DerivedValue, type SeidrChild, type SeidrElementTagNameMap, SeidrError } from "@fimbul-works/seidr";
import { DATA_COMPONENT_TIME_FIELD } from "../constants.js";
import {
  FormControlErrorMessage,
  type FormControlErrorMessageProps,
} from "../form-control/form-control-error-message.js";
import type { TimeFieldErrorMessageProps } from "./types.js";
import { resolveChildren } from "./util.js";

/**
 * Error message element for the TimeField component.
 */
export function TimeFieldErrorMessage<T extends keyof SeidrElementTagNameMap = "span">(
  props: TimeFieldErrorMessageProps<T> = {} as TimeFieldErrorMessageProps<T>,
  children?: SeidrChild,
): DerivedValue<SeidrElementTagNameMap[T] | null> {
  const {
    as = "span" as T,
    instance,
    dataComponent = DATA_COMPONENT_TIME_FIELD,
    children: propsChildren,
    ...rest
  } = props;

  if (!instance) {
    throw new SeidrError("TimeFieldErrorMessage requires an instance coordinator");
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
