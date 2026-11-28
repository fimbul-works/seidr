import { type SeidrChild, type SeidrElementTagNameMap, SeidrError } from "@fimbul-works/seidr";
import { DATA_PART_DESCRIPTION } from "../constants.js";
import { FormControlDescription, type FormControlDescriptionProps } from "../form-control/form-control-description.js";
import type { RatingDescriptionProps } from "./types.js";
import { resolveChildren } from "./util.js";

/**
 * Helper description text element for the Rating system.
 * Delegates to FormControlDescription for reactive ARIA `aria-describedby` registration.
 */
export function RatingDescription<T extends keyof SeidrElementTagNameMap = "span">(
  props: RatingDescriptionProps<T> = {} as RatingDescriptionProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "span" as T,
    instance,
    dataComponent,
    dataPart = DATA_PART_DESCRIPTION,
    children: propsChildren,
    ...rest
  } = props;

  if (!instance) {
    throw new SeidrError("RatingDescription requires an instance coordinator");
  }

  return FormControlDescription<T>(
    {
      ...rest,
      as,
      instance: instance.formControl,
      dataComponent: dataComponent ?? instance.dataComponent,
      dataPart,
      dataOrientation: instance.orientation,
    } as FormControlDescriptionProps<T>,
    resolveChildren(children, propsChildren),
  );
}
