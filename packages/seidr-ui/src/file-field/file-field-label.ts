import { type SeidrChild, type SeidrElementTagNameMap, SeidrError } from "@fimbul-works/seidr";
import { DATA_COMPONENT_FILE_FIELD } from "../constants.js";
import { FormControlLabel, type FormControlLabelProps } from "../form-control/form-control-label.js";
import type { FileFieldLabelProps } from "./types.js";
import { resolveChildren } from "./util.js";

/**
 * Label element associated with the FileField's hidden input.
 */
export function FileFieldLabel<T extends keyof SeidrElementTagNameMap = "label">(
  props: FileFieldLabelProps<T> = {} as FileFieldLabelProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "label" as T,
    instance,
    dataComponent = DATA_COMPONENT_FILE_FIELD,
    children: propsChildren,
    ...rest
  } = props;

  if (!instance) {
    throw new SeidrError("FileFieldLabel requires an instance coordinator");
  }

  return FormControlLabel<T>(
    {
      as,
      instance: instance.formControl,
      dataComponent,
      ...rest,
    } as FormControlLabelProps<T>,
    resolveChildren(children, propsChildren),
  );
}
