import { isUndef } from "@fimbul-works/hvat";
import { createComponent } from "@fimbul-works/seidr";
import { createProgress } from "./create-progress.js";
import type { ProgressProps, ProgressRootProps } from "./types.js";

/**
 * Unified all-in-one Progress component (Tier 1).
 * Renders an accessible progress bar (role="progressbar") with label, value label, track, and fill.
 */
export const Progress = createComponent((props: ProgressProps = {}) => {
  const {
    id,
    value,
    minValue,
    maxValue,
    indeterminate,
    getValueLabel,
    role,
    dataComponent,
    as = "div",
    label,
    valueLabel,
    rootProps = {},
    headerProps = {},
    trackProps = {},
    fillProps = {},
    labelProps = {},
    valueLabelProps = {},
    children,
  } = props;

  const progress = createProgress({
    id,
    value,
    minValue,
    maxValue,
    indeterminate,
    getValueLabel,
    role,
    dataComponent,
  });

  const hasLabel = !isUndef(label) && label !== null && label !== false;
  const hasValueLabel = !isUndef(valueLabel) && valueLabel !== null && valueLabel !== false;
  const header =
    hasLabel || hasValueLabel
      ? progress.Header(headerProps, [
          hasLabel ? progress.Label(labelProps, label) : null,
          hasValueLabel
            ? progress.ValueLabel(valueLabelProps, typeof valueLabel === "boolean" ? undefined : valueLabel)
            : null,
        ])
      : null;

  return progress.Root({ as, ...rootProps } as Omit<ProgressRootProps<"div">, "instance">, [
    header,
    progress.Track(trackProps, [progress.Fill(fillProps)]),
    children,
  ]);
}, "Progress");
