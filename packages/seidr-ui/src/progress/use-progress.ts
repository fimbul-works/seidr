import { createValue, unwrapValue, useId } from "@fimbul-works/seidr";
import { DATA_COMPONENT_PROGRESS } from "../constants.js";
import { combineReactive, mapReactive, toDataAttr } from "../utils/reactive.js";
import { createSlotIdRegistrar } from "../utils/slot-id.js";
import type { ProgressDataSet, UseProgressOptions, UseProgressResult } from "./types.js";

/**
 * Headless state and logic coordinator for Progress bars.
 */
export function useProgress(options: UseProgressOptions = {}): UseProgressResult {
  const {
    id: customId,
    value: rawValueProp,
    minValue = 0,
    maxValue = 100,
    indeterminate: rawIndeterminateProp = false,
    getValueLabel,
    role = "progressbar",
    dataComponent = DATA_COMPONENT_PROGRESS,
  } = options;

  const id = customId ?? useId(dataComponent);
  const rawValue = rawValueProp ?? 0;
  const isIndeterminate = mapReactive(rawIndeterminateProp, Boolean);

  const safeMaxValue = Math.max(minValue, maxValue);
  const hasPositiveRange = safeMaxValue > minValue;
  const range = safeMaxValue - minValue;

  const clampValue = (v: number): number => {
    const num = Number.isFinite(v) ? v : minValue;
    return Math.min(Math.max(num, minValue), safeMaxValue);
  };

  // Clamped value derived from rawValue within [minValue, safeMaxValue]
  const clampedValue = mapReactive(rawValue, clampValue);

  // Percentage [0, 1]
  const valuePercent = mapReactive(clampedValue, (v) => (hasPositiveRange ? (v - minValue) / range : 0));

  // Formatted value label: undefined when indeterminate
  const valueLabel = combineReactive([isIndeterminate, clampedValue, valuePercent], () => {
    if (unwrapValue(isIndeterminate)) {
      return undefined;
    }
    const val = unwrapValue(clampedValue);
    if (getValueLabel) {
      return getValueLabel({ value: val, min: minValue, max: safeMaxValue });
    }
    return `${Math.round(unwrapValue(valuePercent) * 100)}%`;
  });

  // Progress state: "loading" | "complete" | undefined
  const progressState =
    role === "meter"
      ? undefined
      : combineReactive([isIndeterminate, valuePercent], () => {
          if (unwrapValue(isIndeterminate)) {
            return undefined;
          }
          return unwrapValue(valuePercent) >= 1 ? "complete" : "loading";
        });

  // CSS fill width string
  const fillWidth = combineReactive([isIndeterminate, valuePercent], () => {
    if (unwrapValue(isIndeterminate)) {
      return undefined;
    }
    return `${unwrapValue(valuePercent) * 100}%`;
  });

  const labelId = createValue<string | undefined>(undefined, { hydrate: false });
  const registerLabel = createSlotIdRegistrar(labelId);

  const dataset: ProgressDataSet =
    role === "meter"
      ? {}
      : {
          dataProgress: progressState,
          dataIndeterminate: toDataAttr(isIndeterminate),
        };

  return {
    id,
    role,
    dataComponent,
    value: clampedValue,
    valuePercent,
    valueLabel,
    isIndeterminate,
    progressState,
    minValue,
    maxValue: safeMaxValue,
    fillWidth,
    labelId,
    registerLabel,
    dataset,
  };
}
