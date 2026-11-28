import {
  $,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_PART_HEADER } from "../constants.js";
import type { ProgressHeaderProps } from "./types.js";

/**
 * Semantic header container element for grouping Progress/Meter Label and ValueLabel.
 */
export function ProgressHeader<T extends keyof SeidrElementTagNameMap = "div">(
  props: ProgressHeaderProps<T> = {},
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const { as = "div" as T, instance: progress, dataComponent, ...rest } = props;

  if (!progress) {
    throw new SeidrError("ProgressHeader requires an instance coordinator");
  }

  return $(
    as,
    {
      ...progress.dataset,
      dataComponent: dataComponent ?? progress.dataComponent,
      dataPart: DATA_PART_HEADER,
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
