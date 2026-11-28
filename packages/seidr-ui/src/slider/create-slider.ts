import type { SeidrChild, SeidrElementTagNameMap } from "@fimbul-works/seidr";
import { SliderDescription } from "./slider-description.js";
import { SliderErrorMessage } from "./slider-error-message.js";
import { SliderFill } from "./slider-fill.js";
import { SliderInput } from "./slider-input.js";
import { SliderLabel } from "./slider-label.js";
import { SliderRoot } from "./slider-root.js";
import { SliderThumb } from "./slider-thumb.js";
import { SliderTrack } from "./slider-track.js";
import { SliderValueLabel } from "./slider-value-label.js";
import type {
  SliderDescriptionProps,
  SliderErrorMessageProps,
  SliderFillProps,
  SliderInputProps,
  SliderInstance,
  SliderLabelProps,
  SliderRootProps,
  SliderThumbProps,
  SliderTrackProps,
  SliderValueLabelProps,
  UseSliderOptions,
} from "./types.js";
import { useSlider } from "./use-slider.js";

/**
 * Creates a fine-grained coordinator instance for Slider with pre-bound compound element helpers.
 */
export function createSlider(options: UseSliderOptions = {}): SliderInstance {
  const instance = useSlider(options);

  return {
    ...instance,
    Root: <T extends keyof SeidrElementTagNameMap = "div">(
      props?: Omit<SliderRootProps<T>, "instance">,
      children?: SeidrChild,
    ) => SliderRoot<T>({ instance, ...props } as SliderRootProps<T>, children),
    Track: <T extends keyof SeidrElementTagNameMap = "div">(
      props?: Omit<SliderTrackProps<T>, "instance">,
      children?: SeidrChild,
    ) => SliderTrack<T>({ instance, ...props } as SliderTrackProps<T>, children),
    Fill: <T extends keyof SeidrElementTagNameMap = "div">(
      props?: Omit<SliderFillProps<T>, "instance">,
      children?: SeidrChild,
    ) => SliderFill<T>({ instance, ...props } as SliderFillProps<T>, children),
    Thumb: <T extends keyof SeidrElementTagNameMap = "span">(
      props?: Omit<SliderThumbProps<T>, "instance">,
      children?: SeidrChild,
    ) => SliderThumb<T>({ instance, ...props } as SliderThumbProps<T>, children),
    Input: (props?: Omit<SliderInputProps, "instance">) => SliderInput({ instance, ...props }),
    Label: <T extends keyof SeidrElementTagNameMap = "label">(
      props?: Omit<SliderLabelProps<T>, "instance">,
      children?: SeidrChild,
    ) => SliderLabel<T>({ instance, ...props } as SliderLabelProps<T>, children),
    ValueLabel: <T extends keyof SeidrElementTagNameMap = "div">(
      props?: Omit<SliderValueLabelProps<T>, "instance">,
      children?: SeidrChild,
    ) => SliderValueLabel<T>({ instance, ...props } as SliderValueLabelProps<T>, children),
    Description: <T extends keyof SeidrElementTagNameMap = "div">(
      props?: Omit<SliderDescriptionProps<T>, "instance">,
      children?: SeidrChild,
    ) => SliderDescription<T>({ instance, ...props } as SliderDescriptionProps<T>, children),
    ErrorMessage: <T extends keyof SeidrElementTagNameMap = "div">(
      props?: Omit<SliderErrorMessageProps<T>, "instance">,
      children?: SeidrChild,
    ) => SliderErrorMessage<T>({ instance, ...props } as SliderErrorMessageProps<T>, children),
  };
}
