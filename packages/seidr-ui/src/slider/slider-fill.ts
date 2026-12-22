import {
  $,
  isValue,
  mergeStyleProps,
  type ReactiveStyleDeclaration,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_SLIDER, DATA_PART_FILL } from "../constants.js";
import { combineReactive } from "../utils/reactive.js";
import type { SliderFillProps } from "./types.js";

/**
 * Visual element representing the active filled portion of the slider track.
 */
export function SliderFill<T extends keyof SeidrElementTagNameMap = "div">(
  props: SliderFillProps<T> = {},
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance: slider,
    style: userStyle,
    dataComponent = DATA_COMPONENT_SLIDER,
    dataPart = DATA_PART_FILL,
    ...rest
  } = props;

  if (!slider) {
    throw new SeidrError("SliderFill requires an instance coordinator");
  }

  const minPct = combineReactive([slider.values, slider.minValue, slider.maxValue], () => {
    const vals = unwrapValue(slider.values);
    const percents = vals.map((v) => slider.getValuePercent(v));
    return vals.length > 1 ? Math.min(...percents) : 0;
  });

  const maxPct = combineReactive([slider.values, slider.minValue, slider.maxValue], () => {
    const vals = unwrapValue(slider.values);
    const percents = vals.map((v) => slider.getValuePercent(v));
    return vals.length > 1 ? Math.max(...percents) : (percents[0] ?? 0);
  });

  const startEdge = combineReactive([slider.orientation, slider.inverted, slider.direction, slider.rootRef], () => {
    if (unwrapValue(slider.orientation) === "vertical") {
      return unwrapValue(slider.inverted) ? "top" : "bottom";
    }
    return slider.isSlidingFromLeft() ? "left" : "right";
  });

  const computeEdgeOffset = (edge: "top" | "bottom" | "left" | "right"): string => {
    const start = unwrapValue(startEdge);
    const minVal = unwrapValue(minPct);
    const maxVal = unwrapValue(maxPct);

    if (edge === start) {
      return `${minVal * 100}%`;
    }
    if (
      (start === "top" && edge === "bottom") ||
      (start === "bottom" && edge === "top") ||
      (start === "left" && edge === "right") ||
      (start === "right" && edge === "left")
    ) {
      return `${(1 - maxVal) * 100}%`;
    }
    return "";
  };

  let baseStyle: ReactiveStyleDeclaration;

  if (isValue(slider.orientation)) {
    baseStyle = {
      top: combineReactive([startEdge, minPct, maxPct], () => computeEdgeOffset("top")),
      bottom: combineReactive([startEdge, minPct, maxPct], () => computeEdgeOffset("bottom")),
      left: combineReactive([startEdge, minPct, maxPct], () => computeEdgeOffset("left")),
      right: combineReactive([startEdge, minPct, maxPct], () => computeEdgeOffset("right")),
    };
  } else if (unwrapValue(slider.orientation) === "vertical") {
    baseStyle = {
      top: combineReactive([startEdge, minPct, maxPct], () => computeEdgeOffset("top")),
      bottom: combineReactive([startEdge, minPct, maxPct], () => computeEdgeOffset("bottom")),
    };
  } else {
    baseStyle = {
      left: combineReactive([startEdge, minPct, maxPct], () => computeEdgeOffset("left")),
      right: combineReactive([startEdge, minPct, maxPct], () => computeEdgeOffset("right")),
    };
  }

  return $(
    as,
    {
      style: mergeStyleProps(baseStyle, userStyle),
      ...slider.dataset,
      dataComponent,
      dataPart,
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
