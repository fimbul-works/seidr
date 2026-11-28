import {
  $,
  getComponentScope,
  onUnmounted,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_PART_LABEL } from "../constants.js";
import { deriveId } from "../utils/reactive.js";
import type { ProgressLabelProps } from "./types.js";

/**
 * Accessible text label for the progress bar.
 */
export function ProgressLabel<T extends keyof SeidrElementTagNameMap = "span">(
  props: ProgressLabelProps<T> = {},
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const { as = "span" as T, instance: progress, id: customId, dataComponent, ...rest } = props;

  if (!progress) {
    throw new SeidrError("ProgressLabel requires an instance coordinator");
  }

  const id = customId ?? deriveId(progress.id, "label");
  const unregister = progress.registerLabel(id);
  if (getComponentScope()) {
    onUnmounted(unregister);
  }

  return $(
    as,
    {
      id,
      ...progress.dataset,
      dataComponent: dataComponent ?? progress.dataComponent,
      dataPart: DATA_PART_LABEL,
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
