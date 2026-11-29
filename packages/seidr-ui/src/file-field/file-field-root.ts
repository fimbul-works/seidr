import {
  $,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_FILE_FIELD, DATA_PART_ROOT } from "../constants.js";
import { combineARIADescribedBy, combineARIALabelledBy, extractARIAProps } from "../utils/aria.js";
import { toARIABool } from "../utils/reactive.js";
import type { FileFieldRootProps } from "./types.js";
import { resolveChildren } from "./util.js";
import { isUndef } from "@fimbul-works/hvat";

/**
 * Top-level container element for the FileField component (role="group").
 */
export function FileFieldRoot<T extends keyof SeidrElementTagNameMap = "div">(
  props: FileFieldRootProps<T> = {} as FileFieldRootProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance,
    dataComponent = DATA_COMPONENT_FILE_FIELD,
    id: customId,
    children: propsChildren,
    ...rawRest
  } = props;

  if (!instance) {
    throw new SeidrError("FileFieldRoot requires an instance coordinator");
  }

  const [ariaProps, rest] = extractARIAProps(rawRest);

  const ariaLabelledBy = combineARIALabelledBy({
    ariaLabelledBy: ariaProps.ariaLabelledBy,
    ariaLabel: ariaProps.ariaLabel,
    internalLabelId: instance.formControl.ariaLabelledBy,
    fieldId: instance.formControl.fieldId,
  });

  const ariaDescribedBy = combineARIADescribedBy({
    ariaDescribedBy: ariaProps.ariaDescribedBy,
    internalDescribedBy: instance.formControl.ariaDescribedBy,
  });

  return $(
    as,
    {
      role: "group",
      id: customId ?? instance.formControl.id,
      ariaInvalid: toARIABool(instance.formControl.isInvalid),
      ariaRequired: toARIABool(instance.isRequired),
      ariaDisabled: toARIABool(instance.isDisabled),
      ariaReadOnly: toARIABool(instance.isReadOnly),
      ...(!isUndef(ariaProps.ariaLabel) ? { ariaLabel: ariaProps.ariaLabel } : {}),
      ariaLabelledBy,
      ariaDescribedBy,
      ...(!isUndef(ariaProps.ariaErrorMessage) ? { ariaErrorMessage: ariaProps.ariaErrorMessage } : {}),
      ...instance.formControl.dataset,
      dataComponent,
      dataPart: DATA_PART_ROOT,
      ...rest,
    } as SeidrElementProps<T>,
    resolveChildren(children, propsChildren),
  );
}
