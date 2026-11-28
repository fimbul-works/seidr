import { type SeidrChild, type SeidrElementTagNameMap, SeidrError } from "@fimbul-works/seidr";
import { DATA_COMPONENT_FILE_FIELD } from "../constants.js";
import { FormControlDescription, type FormControlDescriptionProps } from "../form-control/form-control-description.js";
import type { FileFieldDescriptionProps } from "./types.js";
import { resolveChildren } from "./util.js";

/**
 * Description hint element for the FileField component.
 */
export function FileFieldDescription<T extends keyof SeidrElementTagNameMap = "span">(
  props: FileFieldDescriptionProps<T> = {} as FileFieldDescriptionProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "span" as T,
    instance,
    dataComponent = DATA_COMPONENT_FILE_FIELD,
    children: propsChildren,
    ...rest
  } = props;

  if (!instance) {
    throw new SeidrError("FileFieldDescription requires an instance coordinator");
  }

  return FormControlDescription<T>(
    {
      as,
      instance: instance.formControl,
      dataComponent,
      ...rest,
    } as FormControlDescriptionProps<T>,
    resolveChildren(children, propsChildren),
  );
}
