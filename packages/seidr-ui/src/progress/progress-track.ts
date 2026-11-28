import {
  $,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_PART_TRACK } from "../constants.js";
import type { ProgressTrackProps } from "./types.js";

/**
 * Visual track element containing the progress fill.
 */
export function ProgressTrack<T extends keyof SeidrElementTagNameMap = "div">(
  props: ProgressTrackProps<T> = {},
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const { as = "div" as T, instance: progress, dataComponent, ...rest } = props;

  if (!progress) {
    throw new SeidrError("ProgressTrack requires an instance coordinator");
  }

  return $(
    as,
    {
      ...progress.dataset,
      dataComponent: dataComponent ?? progress.dataComponent,
      dataPart: DATA_PART_TRACK,
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
