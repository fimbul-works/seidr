import {
  $,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_PART_ROOT } from "../constants.js";
import { extractARIAProps } from "../utils/aria.js";
import { combineReactive } from "../utils/reactive.js";
import type { ProgressRootProps } from "./types.js";

/**
 * Root container for progress bar elements (role="progressbar").
 */
export function ProgressRoot<T extends keyof SeidrElementTagNameMap = "div">(
  props: ProgressRootProps<T> = {},
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const { as = "div" as T, instance: progress, id: customId, role, dataComponent, ...otherProps } = props;
  const [aria, rest] = extractARIAProps(otherProps);

  if (!progress) {
    throw new SeidrError("ProgressRoot requires an instance coordinator");
  }

  const ariaValuenow = combineReactive([progress.isIndeterminate, progress.value], () =>
    unwrapValue(progress.isIndeterminate) ? undefined : unwrapValue(progress.value),
  );

  const effectiveARIALabelledBy = combineReactive([aria.ariaLabelledBy, aria.ariaLabel, progress.labelId], () => {
    const customLabelledBy = unwrapValue(aria.ariaLabelledBy);
    if (customLabelledBy) {
      return customLabelledBy;
    }
    if (unwrapValue(aria.ariaLabel)) {
      return undefined;
    }
    return progress.labelId();
  });

  return $<T>(
    as,
    {
      id: customId ?? progress.id,
      role: role ?? progress.role,
      ariaValuemin: progress.minValue,
      ariaValuemax: progress.maxValue,
      ariaValuenow,
      ariaValuetext: progress.valueLabel,
      ariaLabel: aria.ariaLabel,
      ariaLabelledBy: effectiveARIALabelledBy,
      ariaDescribedBy: aria.ariaDescribedBy,
      ariaErrorMessage: aria.ariaErrorMessage,
      ...progress.dataset,
      dataComponent: dataComponent ?? progress.dataComponent,
      dataPart: DATA_PART_ROOT,
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
