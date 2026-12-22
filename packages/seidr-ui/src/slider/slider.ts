import { isBool, isUndef } from "@fimbul-works/hvat";
import { createComponent, createValue, isValue, List, unwrapValue } from "@fimbul-works/seidr";
import { createSlider } from "./create-slider.js";
import type { SliderProps, SliderRootProps } from "./types.js";

/**
 * Unified all-in-one Slider component.
 * Creates an accessible continuous or stepped slider with full WAI-ARIA compliance in one call.
 */
export const Slider = createComponent((props: SliderProps = {}) => {
  const {
    id,
    value,
    defaultValue,
    onChange,
    onChangeEnd,
    minValue,
    maxValue,
    step,
    minStepsBetweenThumbs,
    orientation = "horizontal",
    inverted,
    validationState,
    required,
    disabled,
    readOnly,
    name,
    getValueLabel,
    as = "div",
    label,
    valueLabel,
    description,
    errorMessage,
    thumbs,
    rootProps = {},
    trackProps = {},
    fillProps = {},
    thumbProps = {},
    inputProps = {},
    labelProps = {},
    valueLabelProps = {},
    descriptionProps = {},
    errorMessageProps = {},
    children,
  } = props;

  const slider = createSlider({
    id,
    value,
    defaultValue,
    onChange,
    onChangeEnd,
    minValue,
    maxValue,
    step,
    minStepsBetweenThumbs,
    orientation,
    inverted,
    validationState,
    required,
    disabled,
    readOnly,
    name,
    getValueLabel,
  });

  const getThumbCount = (): number => {
    const explicit = unwrapValue(thumbs);
    if (!isUndef(explicit)) {
      return Math.max(0, explicit);
    }
    return Math.max(1, unwrapValue(slider.values).length);
  };

  const makeIndices = (count: number): number[] => Array.from({ length: count }, (_, index) => index);
  const thumbIndices = createValue<number[]>(makeIndices(getThumbCount()), { hydrate: false });

  const syncThumbCount = () => {
    const nextCount = getThumbCount();
    if (nextCount !== thumbIndices().length) {
      thumbIndices(makeIndices(nextCount));
    }
  };

  if (isValue(slider.values)) {
    slider.values.watch(syncThumbCount);
  }
  if (isValue(thumbs)) {
    thumbs.watch(syncThumbCount);
  }

  const thumbList = List(
    thumbIndices,
    (index) => index,
    (indexVal) => {
      const idx = indexVal();
      return [slider.Thumb({ index: idx, ...thumbProps }), slider.Input({ index: idx, ...inputProps })];
    },
    "SliderThumbs",
  );

  const trackElement = slider.Track(trackProps, [slider.Fill(fillProps), thumbList]);

  return slider.Root({ as, ...rootProps } as Omit<SliderRootProps<"div">, "instance">, [
    !isUndef(label) ? slider.Label(labelProps, label) : null,
    !isUndef(valueLabel) && valueLabel !== false
      ? slider.ValueLabel(valueLabelProps, isBool(valueLabel) ? undefined : valueLabel)
      : null,
    trackElement,
    !isUndef(description) ? slider.Description(descriptionProps, description) : null,
    !isUndef(errorMessage) ? slider.ErrorMessage(errorMessageProps, errorMessage) : null,
    children,
  ]);
}, "Slider");
