import { type SeidrChild, type SeidrElementTagNameMap, SeidrError } from "@fimbul-works/seidr";
import { DATA_PART_LABEL } from "../constants.js";
import { FormControlLabel, type FormControlLabelProps } from "../form-control/form-control-label.js";
import type { RatingLabelProps } from "./types.js";
import { resolveChildren } from "./util.js";

/**
 * Accessible label component for the Rating group.
 * Delegates to FormControlLabel for reactive ARIA `aria-labelledby` registration.
 */
export function RatingLabel<T extends keyof SeidrElementTagNameMap = "span">(
  props: RatingLabelProps<T> = {} as RatingLabelProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "span" as T,
    instance,
    dataComponent,
    dataPart = DATA_PART_LABEL,
    children: propsChildren,
    ...rest
  } = props;

  if (!instance) {
    throw new SeidrError("RatingLabel requires an instance coordinator");
  }

  return FormControlLabel<T>(
    {
      ...rest,
      as,
      instance: instance.formControl,
      dataComponent: dataComponent ?? instance.dataComponent,
      dataPart,
      dataOrientation: instance.orientation,
    } as FormControlLabelProps<T>,
    resolveChildren(children, propsChildren),
  );
}
