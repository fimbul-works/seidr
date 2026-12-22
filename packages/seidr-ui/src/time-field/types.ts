import type {
  CleanupFunction,
  DerivedValue,
  ObservableValue,
  ReactiveValue,
  Ref,
  SeidrChild,
  SeidrElementProps,
  SeidrElementTagNameMap,
} from "@fimbul-works/seidr";
import type { UseFormControlOptions, UseFormControlResult, ValidationState } from "../form-control/types.js";

export type TimeFieldGranularity = "hour" | "minute" | "second";

export type TimeFieldHourCycle = 12 | 24;

export type SegmentType = "hour" | "minute" | "second" | "dayPeriod";

export interface Time {
  hour?: number;
  minute?: number;
  second?: number;
}

export interface TimeFieldIntlTranslations {
  hour: string;
  minute: string;
  second: string;
  am: string;
  pm: string;
  dayPeriod: string;
  timeZoneName: string;
  selectedTimeDescription: (time: string) => string;
}

export interface UseTimeFieldOptions extends UseFormControlOptions {
  /** The current time value (controlled). */
  value?: ReactiveValue<Time | undefined>;
  /** The default time value (uncontrolled). */
  defaultValue?: Time;
  /** Handler called when the time value changes. */
  onChange?: (value: Time) => void;
  /** Whether to display time in 12 or 24 hour cycle. Defaults to 12. */
  hourCycle?: ReactiveValue<TimeFieldHourCycle>;
  /** Smallest unit displayed. Defaults to "minute". */
  granularity?: ReactiveValue<TimeFieldGranularity>;
  /** Whether hours always show leading zero (e.g. 09 vs 9). Defaults to false. */
  forceLeadingZeros?: ReactiveValue<boolean>;
  /** Placeholder time shown when no value is selected. */
  placeholder?: Time;
  /** Minimum allowed time value. */
  min?: Time;
  /** Maximum allowed time value. */
  max?: Time;
  /** Localized translation dictionary. */
  translations?: Partial<TimeFieldIntlTranslations>;
}

export interface UseTimeFieldResult {
  /** Static or read-only reactive current time. */
  value: ReactiveValue<Time | undefined>;
  /** Updates the time value. */
  setValue: (value: Partial<Time> | undefined) => void;
  /** Formatted time string (e.g. "02:30 PM" or "14:30"). */
  formattedValue: ReactiveValue<string>;
  /** Hour cycle (12 or 24), static or reactive. */
  hourCycle: ReactiveValue<TimeFieldHourCycle>;
  /** Granularity, static or reactive. */
  granularity: ReactiveValue<TimeFieldGranularity>;
  /** Force leading zeros flag, static or reactive. */
  forceLeadingZeros: ReactiveValue<boolean>;
  /** Placeholder time. */
  placeholder?: Time;
  /** Minimum time boundary. */
  min?: Time;
  /** Maximum time boundary. */
  max?: Time;
  /** Localized translations. */
  translations: TimeFieldIntlTranslations;
  /** Static or reactive array of active segments based on granularity and hourCycle. */
  segments: ReactiveValue<SegmentType[]>;
  /** Underlying form control coordinator. */
  formControl: UseFormControlResult;
  /** Static or derived disabled state. */
  isDisabled: ReactiveValue<boolean>;
  /** Static or derived read-only state. */
  isReadOnly: ReactiveValue<boolean>;
  /** Static or derived required state. */
  isRequired: ReactiveValue<boolean>;
  /** Static or derived validation state ("valid" | "invalid" | undefined). */
  validationState: ReactiveValue<ValidationState | undefined>;
  /** Registered screen-reader value description element ID. */
  valueDescriptionId: ObservableValue<string | undefined>;
  /** Registers or overrides the value description element ID. Returns a cleanup function. */
  registerValueDescription: (id: ReactiveValue<string> | ObservableValue<string | undefined>) => CleanupFunction;
  /** Combined reactive aria-describedby string incorporating value description, description, and error message. */
  ariaDescribedBy: DerivedValue<string | undefined>;
  /** Reference to the segments input container. */
  inputRef: Ref<HTMLElement>;
  /** Registers a DOM element for a given segment token to support keyboard focus shifting. */
  registerSegmentRef: (segment: SegmentType, el: HTMLElement | null) => void;
  /** Moves keyboard focus to the next segment token. */
  focusNext: (currentSegment: SegmentType) => void;
  /** Moves keyboard focus to the previous segment token. */
  focusPrevious: (currentSegment: SegmentType) => void;
  /** Returns the numeric or string value for a given segment. */
  getSegmentValue: (segment: SegmentType) => number | string | undefined;
  /** Returns the formatted text displayed for a given segment. */
  getSegmentText: (segment: SegmentType) => string;
  /** Adjusts the value of a segment by a delta (step). */
  adjustSegment: (segment: SegmentType, delta: number) => void;
  /** Sets a segment to its minimum value. */
  setSegmentMin: (segment: SegmentType) => void;
  /** Sets a segment to its maximum value. */
  setSegmentMax: (segment: SegmentType) => void;
  /** Handles typing digits or AM/PM keys into a segment. Returns true if key was handled. */
  handleSegmentKeyInput: (segment: SegmentType, key: string) => boolean;
  /** Handles Backspace key on a segment. */
  handleSegmentBackspace: (segment: SegmentType) => void;
}

// ---------------------------------------------------------------------------
// Subcomponent Options & Props
// ---------------------------------------------------------------------------

export interface TimeFieldRootOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  as?: T;
  instance?: UseTimeFieldResult;
  dataComponent?: string;
  children?: SeidrChild;
}
export type TimeFieldRootProps<T extends keyof SeidrElementTagNameMap = "div"> = TimeFieldRootOptions<T> &
  SeidrElementProps<T>;

export interface TimeFieldLabelOptions<T extends keyof SeidrElementTagNameMap = "label"> {
  as?: T;
  instance?: UseTimeFieldResult;
  dataComponent?: string;
  htmlFor?: ReactiveValue<string> | null;
  children?: SeidrChild;
}
export type TimeFieldLabelProps<T extends keyof SeidrElementTagNameMap = "label"> = TimeFieldLabelOptions<T> &
  Omit<SeidrElementProps<T>, "htmlFor" | "instance" | "dataComponent" | "children">;

export interface TimeFieldInputOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  as?: T;
  instance?: UseTimeFieldResult;
  dataComponent?: string;
  children?: SeidrChild;
}
export type TimeFieldInputProps<T extends keyof SeidrElementTagNameMap = "div"> = TimeFieldInputOptions<T> &
  SeidrElementProps<T>;

export interface TimeFieldSegmentOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  as?: T;
  instance?: UseTimeFieldResult;
  segment: SegmentType;
  dataComponent?: string;
  children?: SeidrChild;
}
export type TimeFieldSegmentProps<T extends keyof SeidrElementTagNameMap = "div"> = TimeFieldSegmentOptions<T> &
  SeidrElementProps<T>;

export interface TimeFieldSeparatorOptions<T extends keyof SeidrElementTagNameMap = "span"> {
  as?: T;
  instance?: UseTimeFieldResult;
  dataComponent?: string;
  children?: SeidrChild;
}
export type TimeFieldSeparatorProps<T extends keyof SeidrElementTagNameMap = "span"> = TimeFieldSeparatorOptions<T> &
  SeidrElementProps<T>;

export interface TimeFieldHiddenInputOptions {
  instance?: UseTimeFieldResult;
  dataComponent?: string;
}
export type TimeFieldHiddenInputProps = TimeFieldHiddenInputOptions & Omit<SeidrElementProps<"input">, "type">;

export interface TimeFieldValueDescriptionOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  as?: T;
  instance?: UseTimeFieldResult;
  dataComponent?: string;
  children?: SeidrChild;
}
export type TimeFieldValueDescriptionProps<T extends keyof SeidrElementTagNameMap = "div"> =
  TimeFieldValueDescriptionOptions<T> & SeidrElementProps<T>;

export interface TimeFieldDescriptionOptions<T extends keyof SeidrElementTagNameMap = "span"> {
  as?: T;
  instance?: UseTimeFieldResult;
  dataComponent?: string;
  children?: SeidrChild;
}
export type TimeFieldDescriptionProps<T extends keyof SeidrElementTagNameMap = "span"> =
  TimeFieldDescriptionOptions<T> & SeidrElementProps<T>;

export interface TimeFieldErrorMessageOptions<T extends keyof SeidrElementTagNameMap = "span"> {
  as?: T;
  instance?: UseTimeFieldResult;
  forceMount?: ReactiveValue<boolean>;
  dataComponent?: string;
  children?: SeidrChild;
}
export type TimeFieldErrorMessageProps<T extends keyof SeidrElementTagNameMap = "span"> =
  TimeFieldErrorMessageOptions<T> & SeidrElementProps<T>;

// ---------------------------------------------------------------------------
// Coordinator Instance (Tier 2) & High-Level Component Props (Tier 1)
// ---------------------------------------------------------------------------

export interface TimeFieldInstance extends UseTimeFieldResult {
  Root: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: TimeFieldRootProps<T>,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Label: <T extends keyof SeidrElementTagNameMap = "label">(
    props?: TimeFieldLabelProps<T>,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Input: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: TimeFieldInputProps<T>,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Segment: <T extends keyof SeidrElementTagNameMap = "div">(
    props: TimeFieldSegmentProps<T>,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Separator: <T extends keyof SeidrElementTagNameMap = "span">(
    props?: TimeFieldSeparatorProps<T>,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  HiddenInput: (props?: TimeFieldHiddenInputProps) => HTMLInputElement;
  ValueDescription: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: TimeFieldValueDescriptionProps<T>,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Description: <T extends keyof SeidrElementTagNameMap = "span">(
    props?: TimeFieldDescriptionProps<T>,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  ErrorMessage: <T extends keyof SeidrElementTagNameMap = "span">(
    props?: TimeFieldErrorMessageProps<T>,
    children?: SeidrChild,
  ) => DerivedValue<SeidrElementTagNameMap[T] | null>;
}

export type TimeFieldProps<T extends keyof SeidrElementTagNameMap = "div"> = UseTimeFieldOptions & {
  as?: T;
  label?: SeidrChild;
  description?: SeidrChild;
  errorMessage?: SeidrChild;
  rootProps?: TimeFieldRootProps<T>;
  labelProps?: TimeFieldLabelProps<"label">;
  inputProps?: TimeFieldInputProps<"div">;
  hiddenInputProps?: TimeFieldHiddenInputProps;
  descriptionProps?: TimeFieldDescriptionProps<"span">;
  errorMessageProps?: TimeFieldErrorMessageProps<"span">;
} & Omit<SeidrElementProps<T>, "children" | "id" | "onChange">;
