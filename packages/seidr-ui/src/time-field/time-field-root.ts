import {
  $,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_TIME_FIELD, DATA_PART_ROOT } from "../constants.js";
import { combineARIADescribedBy, combineARIALabelledBy, extractARIAProps } from "../utils/aria.js";
import { toARIABool } from "../utils/reactive.js";
import type { TimeFieldRootProps } from "./types.js";
import { resolveChildren } from "./util.js";
import { isUndef } from "@fimbul-works/hvat";

/**
 * Top-level container element for the TimeField component (role="group").
 */
export function TimeFieldRoot<T extends keyof SeidrElementTagNameMap = "div">(
  props: TimeFieldRootProps<T> = {} as TimeFieldRootProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance,
    dataComponent = DATA_COMPONENT_TIME_FIELD,
    id: customId,
    children: propsChildren,
    ...rawRest
  } = props;

  if (!instance) {
    throw new SeidrError("TimeFieldRoot requires an instance coordinator");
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
    internalDescribedBy: instance.ariaDescribedBy,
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
