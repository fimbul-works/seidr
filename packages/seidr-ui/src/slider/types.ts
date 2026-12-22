import type {
  DerivedValue,
  ObservableValue,
  ReactiveValue,
  Ref,
  SeidrChild,
  SeidrElementProps,
  SeidrElementTagNameMap,
  Value,
} from "@fimbul-works/seidr";
import type { FormControlDescriptionOptions } from "../form-control/form-control-description.js";
import type { FormControlErrorMessageOptions } from "../form-control/form-control-error-message.js";
import type { FormControlLabelOptions } from "../form-control/form-control-label.js";
import type { FormControlDataSet, UseFormControlResult, ValidationState } from "../form-control/types.js";
import type { Direction } from "../hooks/use-direction.js";

export type SliderOrientation = "horizontal" | "vertical";

export interface GetValueLabelParams {
  values: number[];
  min: number;
  max: number;
}

export interface UseSliderOptions {
  /** The unique ID of the slider group. */
  id?: ReactiveValue<string>;

  /** Controlled value(s) of the slider. Can be a single number or an array of numbers. */
  value?: ReactiveValue<number[] | number>;

  /** Default value(s) when uncontrolled. */
  defaultValue?: number[] | number;

  /** Callback fired continuously as slider values mutate during sliding. */
  onChange?: (value: number[]) => void;

  /** Callback fired when an interaction ends (pointer up or keyboard release). */
  onChangeEnd?: (value: number[]) => void;

  /**
   * The minimum value permitted.
   * @default 0
   */
  minValue?: ReactiveValue<number>;

  /**
   * The maximum value permitted.
   * @default 100
   */
  maxValue?: ReactiveValue<number>;

  /**
   * The step increment amount.
   * @default 1
   */
  step?: ReactiveValue<number>;

  /**
   * Minimum number of steps permitted between adjacent thumbs.
   * @default 0
   */
  minStepsBetweenThumbs?: ReactiveValue<number>;

  /**
   * The orientation of the slider.
   * @default "horizontal"
   */
  orientation?: ReactiveValue<SliderOrientation>;

  /**
   * Whether the slider visual progression is inverted.
   * @default false
   */
  inverted?: ReactiveValue<boolean>;

  /** Whether the slider should display its "valid" or "invalid" visual styling. */
  validationState?: ReactiveValue<ValidationState | undefined>;

  /** Whether the user must interact with / fill the slider before form submission. */
  required?: ReactiveValue<boolean>;

  /** Whether the entire slider is disabled. */
  disabled?: ReactiveValue<boolean>;

  /** Whether the slider is read-only. */
  readOnly?: ReactiveValue<boolean>;

  /** Form field name for native HTML form submission. */
  name?: ReactiveValue<string>;

  /**
   * Formatter function to format current values for display and ARIA.
   */
  getValueLabel?: (params: GetValueLabelParams) => string;
}

export interface SliderDataSet extends FormControlDataSet {
  dataOrientation: ReactiveValue<SliderOrientation>;
}

export interface UseSliderResult {
  /** Root unique identifier. */
  id: ReactiveValue<string>;

  /** Composed FormControl coordinator for label/description/error ARIA and validation state. */
  formControl: UseFormControlResult;

  /** Static or read-only observable of current values array. */
  values: ReactiveValue<number[]>;

  /** Reads the value of a specific thumb. */
  getThumbValue: (index: number) => number;

  /** Updates the value of a specific thumb (guarded against disabled/readonly). Returns true if value changed. */
  setThumbValue: (index: number, value: number) => boolean;

  /** Computes the minimum permitted value for a specific thumb respecting neighbor thumbs and minStepsBetweenThumbs. */
  getThumbMinValue: (index: number) => number;

  /** Computes the maximum permitted value for a specific thumb respecting neighbor thumbs and minStepsBetweenThumbs. */
  getThumbMaxValue: (index: number) => number;

  /** Derived visual percentage (0 to 1) for a specific thumb (accounting for inverted & RTL). */
  getThumbPercent: (index: number) => DerivedValue<number>;

  /** Calculates normalized percentage (0 to 1) for an arbitrary value. */
  getValuePercent: (value: number) => number;

  /** Derived formatted text label for the current values. */
  getValueLabel: DerivedValue<string>;

  /** Derived formatted ARIA value text for a specific thumb. */
  getThumbValueLabel: (index: number) => DerivedValue<string>;

  /** Index of the currently focused thumb. */
  focusedThumb: Value<number | undefined>;

  /** Index of the thumb currently being dragged, or undefined when idle. */
  draggingThumb: ObservableValue<number | undefined>;

  /** Whether any thumb is currently being dragged. */
  isDragging: DerivedValue<boolean>;

  /** Derived boolean indicating whether a specific thumb is actively being dragged. */
  isThumbDragging: (index: number) => DerivedValue<boolean>;

  /** Configured minimum value. */
  minValue: ReactiveValue<number>;

  /** Configured maximum value. */
  maxValue: ReactiveValue<number>;

  /** Configured step increment. */
  step: ReactiveValue<number>;

  /** Configured minimum steps between adjacent thumbs. */
  minStepsBetweenThumbs: ReactiveValue<number>;

  /** Calculated page size (jump amount for PageUp/PageDown and Shift+Arrow). */
  pageSize: ReactiveValue<number>;

  /** Slider orientation. */
  orientation: ReactiveValue<SliderOrientation>;

  /** Whether progression is visually inverted. */
  inverted: ReactiveValue<boolean>;

  /** Current static or reactive reading direction from useDirection(). */
  direction: ReactiveValue<Direction>;

  /** Returns true when horizontal progression moves left-to-right (accounting for RTL and inverted). */
  isSlidingFromLeft: () => boolean;

  /** Static or read-only observable disabled state. */
  isDisabled: ReactiveValue<boolean>;

  /** Static or read-only observable read-only state. */
  isReadOnly: ReactiveValue<boolean>;

  /** Static or read-only observable required state. */
  isRequired: ReactiveValue<boolean>;

  /** Static or read-only observable invalid state. */
  isInvalid: ReactiveValue<boolean>;

  /** Ref attached to Slider.Root for form reset listening and direction lookup. */
  rootRef: Ref<HTMLElement>;

  /** Resets slider values to defaultValue (used by form reset listener). */
  resetValues: () => void;

  /** Registers the slider track element for geometry calculations. */
  registerTrack: (el: HTMLElement | null) => void;

  /** Reference to the track element. */
  trackElement: ObservableValue<HTMLElement | null>;

  /** Pointer down handler for track clicking / dragging. */
  handleTrackPointerDown: (e: PointerEvent) => void;

  /** Pointer down handler for direct thumb dragging. */
  handleThumbPointerDown: (index: number, e: PointerEvent) => void;

  /** Keydown handler for accessible thumb navigation. */
  handleThumbKeyDown: (index: number, e: KeyboardEvent) => void;

  /** Deterministic ID for a thumb. */
  generateThumbId: (index: number) => ReactiveValue<string>;

  /** Deterministic ID for a hidden input. */
  generateInputId: (index: number) => ReactiveValue<string>;

  /** Name attribute for hidden form input. */
  name: ReactiveValue<string | undefined>;

  /** Reactive semantic dataset attributes for root and parts. */
  dataset: SliderDataSet;
}

export interface SliderRootOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  as?: T;
  instance?: UseSliderResult;
  dataComponent?: string;
  dataPart?: string;
}

export type SliderRootProps<T extends keyof SeidrElementTagNameMap = "div"> = SliderRootOptions<T> &
  SeidrElementProps<T>;

export interface SliderTrackOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  as?: T;
  instance?: UseSliderResult;
  dataComponent?: string;
  dataPart?: string;
}

export type SliderTrackProps<T extends keyof SeidrElementTagNameMap = "div"> = SliderTrackOptions<T> &
  SeidrElementProps<T>;

export interface SliderFillOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  as?: T;
  instance?: UseSliderResult;
  dataComponent?: string;
  dataPart?: string;
}

export type SliderFillProps<T extends keyof SeidrElementTagNameMap = "div"> = SliderFillOptions<T> &
  SeidrElementProps<T>;

export interface SliderThumbOptions<T extends keyof SeidrElementTagNameMap = "span"> {
  as?: T;
  index?: number;
  instance?: UseSliderResult;
  dataComponent?: string;
  dataPart?: string;
}

export type SliderThumbProps<T extends keyof SeidrElementTagNameMap = "span"> = SliderThumbOptions<T> &
  SeidrElementProps<T>;

export interface SliderInputOptions {
  index?: number;
  instance?: UseSliderResult;
  dataComponent?: string;
  dataPart?: string;
}

export type SliderInputProps = SliderInputOptions & SeidrElementProps<"input">;

export type SliderLabelProps<T extends keyof SeidrElementTagNameMap = "label"> = Omit<
  FormControlLabelOptions<T>,
  "instance"
> & {
  instance?: UseSliderResult;
} & SeidrElementProps<T>;

export interface SliderValueLabelOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  as?: T;
  instance?: UseSliderResult;
  dataComponent?: string;
  dataPart?: string;
}

export type SliderValueLabelProps<T extends keyof SeidrElementTagNameMap = "div"> = SliderValueLabelOptions<T> &
  SeidrElementProps<T>;

export type SliderDescriptionProps<T extends keyof SeidrElementTagNameMap = "div"> = Omit<
  FormControlDescriptionOptions<T>,
  "instance"
> & {
  instance?: UseSliderResult;
} & SeidrElementProps<T>;

export type SliderErrorMessageProps<T extends keyof SeidrElementTagNameMap = "div"> = Omit<
  FormControlErrorMessageOptions<T>,
  "instance"
> & {
  instance?: UseSliderResult;
} & SeidrElementProps<T>;

export interface SliderInstance extends UseSliderResult {
  /** Pre-bound Slider.Root container element (role="group"). */
  Root: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<SliderRootProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Pre-bound Slider.Track element. */
  Track: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<SliderTrackProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Pre-bound Slider.Fill range/progress fill element. */
  Fill: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<SliderFillProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Pre-bound Slider.Thumb draggable handle element (role="slider"). */
  Thumb: <T extends keyof SeidrElementTagNameMap = "span">(
    props?: Omit<SliderThumbProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Pre-bound Slider.Input hidden range input for HTML form submission. */
  Input: (props?: Omit<SliderInputProps, "instance">) => HTMLInputElement;

  /** Pre-bound Slider.Label label element. */
  Label: <T extends keyof SeidrElementTagNameMap = "label">(
    props?: Omit<SliderLabelProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Pre-bound Slider.ValueLabel text element showing current value. */
  ValueLabel: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<SliderValueLabelProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Pre-bound Slider.Description element. */
  Description: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<SliderDescriptionProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Pre-bound Slider.ErrorMessage element. */
  ErrorMessage: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<SliderErrorMessageProps<T>, "instance">,
    children?: SeidrChild,
  ) => DerivedValue<SeidrElementTagNameMap[T] | null>;
}

export interface SliderProps<TRoot extends keyof SeidrElementTagNameMap = "div"> extends UseSliderOptions {
  /** HTML element tag name for the root container. */
  as?: TRoot;

  /** Accessible label text or element. */
  label?: SeidrChild;

  /** Whether to render the current value label, or custom value label content. */
  valueLabel?: boolean | SeidrChild;

  /** Optional description text or element. */
  description?: SeidrChild;

  /** Optional error message text or element. */
  errorMessage?: SeidrChild;

  /** Number of thumbs to render (default matches value/defaultValue array length or 1). */
  thumbs?: ReactiveValue<number>;

  /** Props passed to Slider.Root. */
  rootProps?: Omit<SliderRootProps<TRoot>, "instance">;

  /** Props passed to Slider.Track. */
  trackProps?: Omit<SliderTrackProps, "instance">;

  /** Props passed to Slider.Fill. */
  fillProps?: Omit<SliderFillProps, "instance">;

  /** Props passed to Slider.Thumb(s). */
  thumbProps?: Omit<SliderThumbProps, "instance">;

  /** Props passed to Slider.Input(s). */
  inputProps?: Omit<SliderInputProps, "instance">;

  /** Props passed to Slider.Label. */
  labelProps?: Omit<SliderLabelProps, "instance">;

  /** Props passed to Slider.ValueLabel. */
  valueLabelProps?: Omit<SliderValueLabelProps, "instance">;

  /** Props passed to Slider.Description. */
  descriptionProps?: Omit<SliderDescriptionProps, "instance">;

  /** Props passed to Slider.ErrorMessage. */
  errorMessageProps?: Omit<SliderErrorMessageProps, "instance">;

  /** Custom children for composite layout sculpting. */
  children?: SeidrChild;
}
