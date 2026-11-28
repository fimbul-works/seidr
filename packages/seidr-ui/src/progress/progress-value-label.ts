import {
  $,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_PART_VALUE_LABEL } from "../constants.js";
import { deriveId } from "../utils/reactive.js";
import type { ProgressValueLabelProps } from "./types.js";

/**
 * Text element displaying the current formatted progress percentage or custom label.
 */
export function ProgressValueLabel<T extends keyof SeidrElementTagNameMap = "span">(
  props: ProgressValueLabelProps<T> = {},
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const { as = "span" as T, instance: progress, id: customId, dataComponent, ...rest } = props;

  if (!progress) {
    throw new SeidrError("ProgressValueLabel requires an instance coordinator");
  }

  return $(
    as,
    {
      id: customId ?? deriveId(progress.id, "value-label"),
      ...progress.dataset,
      dataComponent: dataComponent ?? progress.dataComponent,
      dataPart: DATA_PART_VALUE_LABEL,
      ...rest,
    } as SeidrElementProps<T>,
    children ?? progress.valueLabel,
  );
}
