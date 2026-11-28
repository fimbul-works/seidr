import { type SeidrChild, type SeidrElementTagNameMap, SeidrError } from "@fimbul-works/seidr";
import { DATA_COMPONENT_NUMBER_FIELD, DATA_PART_LABEL } from "../constants.js";
import { FormControlLabel, type FormControlLabelProps } from "../form-control/form-control-label.js";
import type { NumberFieldLabelProps } from "./types.js";

/**
 * NumberFieldLabel provides the accessible label for the number field input.
 */
export function NumberFieldLabel<T extends keyof SeidrElementTagNameMap = "label">(
  props: NumberFieldLabelProps<T> = {} as NumberFieldLabelProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const { instance: nf, dataComponent = DATA_COMPONENT_NUMBER_FIELD, dataPart = DATA_PART_LABEL, ...rest } = props;

  if (!nf) {
    throw new SeidrError("NumberFieldLabel requires an instance coordinator");
  }

  return FormControlLabel(
    {
      instance: nf.formControl,
      dataComponent,
      dataPart,
      ...rest,
    } as FormControlLabelProps<T>,
    children,
  );
}
