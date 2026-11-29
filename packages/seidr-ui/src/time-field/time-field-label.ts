import { type SeidrChild, type SeidrElementTagNameMap, SeidrError } from "@fimbul-works/seidr";
import { DATA_COMPONENT_TIME_FIELD } from "../constants.js";
import { FormControlLabel, type FormControlLabelProps } from "../form-control/form-control-label.js";
import type { TimeFieldLabelProps } from "./types.js";
import { resolveChildren } from "./util.js";

/**
 * Accessible label element for the TimeField component.
 */
export function TimeFieldLabel<T extends keyof SeidrElementTagNameMap = "label">(
  props: TimeFieldLabelProps<T> = {} as TimeFieldLabelProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "label" as T,
    instance,
    dataComponent = DATA_COMPONENT_TIME_FIELD,
    htmlFor = null,
    children: propsChildren,
    ...rest
  } = props;

  if (!instance) {
    throw new SeidrError("TimeFieldLabel requires an instance coordinator");
  }

  return FormControlLabel<T>(
    {
      as,
      instance: instance.formControl,
      dataComponent,
      htmlFor,
      ...rest,
    } as FormControlLabelProps<T>,
    resolveChildren(children, propsChildren),
  );
}
