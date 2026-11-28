import type {
  DerivedValue,
  ObservableValue,
  ReactiveValue,
  Ref,
  SeidrChild,
  SeidrElementProps,
  SeidrElementTagNameMap,
} from "@fimbul-works/seidr";
import type { FormControlDescriptionProps } from "../form-control/form-control-description.js";
import type { FormControlErrorMessageProps } from "../form-control/form-control-error-message.js";
import type { FormControlLabelProps } from "../form-control/form-control-label.js";
import type { FormControlDataSet, UseFormControlOptions, UseFormControlResult } from "../form-control/types.js";

export type { ValidationState } from "../form-control/types.js";

export interface NumberFieldDataSet extends FormControlDataSet {}

export interface UseNumberFieldOptions extends UseFormControlOptions {
  /** The controlled formatted or raw string/numeric value of the number field. */
  value?: ReactiveValue<string | number>;

  /**
   * The default value when initially rendered (uncontrolled).
   * @default undefined
   */
  defaultValue?: string | number;

  /** Event handler called when the formatted text value changes. */
  onChange?: (value: string) => void;

  /** The controlled raw numeric value of the number field. */
  rawValue?: ReactiveValue<number | undefined>;

  /** Event handler called when the raw numeric value changes. */
  onRawValueChange?: (value: number) => void;

  /**
   * The smallest value allowed for the number field.
   * @default -Infinity
   */
  minValue?: number;

  /**
   * The largest value allowed for the number field.
   * @default Infinity
   */
  maxValue?: number;

  /**
   * Step increment/decrement amount for Arrow keys and buttons.
   * @default 1
   */
  step?: number;

  /**
   * Page increment/decrement amount for PageUp / PageDown keys.
   * @default 10 * step
   */
  largeStep?: number;

  /**
   * Whether to increment/decrement when scrolling the mouse wheel over the focused input.
   * @default true
   */
  changeOnWheel?: boolean;

  /**
   * Whether to format the input value.
   * @default true
   */
  format?: boolean;

  /** Options passed to Intl.NumberFormat for formatting. */
  formatOptions?: Intl.NumberFormatOptions;

  /** BCP 47 language tag for formatting, defaults to "en-US". */
  locale?: string;

  /** Custom RegExp pattern restricting allowed typed characters. */
  allowedInput?: RegExp;

  /** The custom string representation of the value (for aria-valuetext). */
  textValue?: ReactiveValue<string | undefined>;
}

export interface UseNumberFieldResult {
  /** Form control coordinator instance. */
  formControl: UseFormControlResult;

  /** Current formatted text value. */
  value: ObservableValue<string>;

  /** Current raw numeric value. */
  rawValue: ObservableValue<number>;

  /** Text representation for aria-valuetext. */
  textValue: ObservableValue<string>;

  /** Sets the value (formats and updates raw value). */
  setValue: (val: string | number) => void;

  /** Varies the value by the given offset (step or largeStep). */
  varyValue: (offset: number) => void;

  /** Formats current value and synchronizes inputs. */
  format: () => void;

  /** Smallest allowed value (`-Infinity` when unbounded). */
  minValue: number;

  /** Largest allowed value (`Infinity` when unbounded). */
  maxValue: number;

  /** Step amount. */
  step: number;

  /** Large step amount. */
  largeStep: number;

  /** Whether wheel scrolling changes value. */
  changeOnWheel: boolean;

  /** Formats a numeric value using configured formatOptions. */
  formatNumber: (n: number) => string;

  /** Parses an input string into a raw numeric value. */
  parseRawValue: (str: string | number | undefined) => number;

  /** Ref to the visible text input element. */
  inputRef: Ref<HTMLInputElement>;

  /** Ref to the hidden form submission input element. */
  hiddenInputRef: Ref<HTMLInputElement>;

  /** Root container ref. */
  rootRef: Ref<HTMLElement>;

  /** Semantic dataset attributes. */
  dataset: NumberFieldDataSet;

  /** Handles input typing events with validation and cursor restoration. */
  handleInput: (e: Event) => void;

  /** Handles wheel events on the focused input. */
  handleWheel: (e: WheelEvent) => void;

  /** Handles keydown events on the input. */
  handleKeyDown: (e: KeyboardEvent) => void;

  /** Handles blur on the input to commit formatting. */
  handleBlur: (e?: FocusEvent) => void;
}

export interface NumberFieldRootOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  /**
   * The HTML element tag name to render.
   * @default "div"
   */
  as?: T;

  /**
   * Explicit number field coordinator instance providing reactive state.
   */
  instance?: UseNumberFieldResult;

  /** Component identifier override. */
  dataComponent?: string;

  /** Part identifier override. */
  dataPart?: string;
}

export type NumberFieldRootProps<T extends keyof SeidrElementTagNameMap = "div"> = NumberFieldRootOptions<T> &
  Omit<SeidrElementProps<T>, "onChange">;

export interface NumberFieldInputOptions<T extends keyof SeidrElementTagNameMap = "input"> {
  /**
   * The HTML element tag name to render.
   * @default "input"
   */
  as?: T;

  /**
   * Explicit number field coordinator instance providing reactive state.
   */
  instance?: UseNumberFieldResult;

  /** Optional explicit element id. */
  id?: ReactiveValue<string>;

  /** Virtual keyboard inputMode hint. Defaults to "decimal". */
  inputMode?: ReactiveValue<string>;

  /** Native input type. Defaults to "text". */
  type?: ReactiveValue<string>;

  /** Autocomplete attribute. Defaults to "off". */
  autocomplete?: string;

  /** Autocorrect attribute. Defaults to "off". */
  autocorrect?: string;

  /** Spellcheck attribute. Defaults to false. */
  spellcheck?: boolean;

  /** Placeholder text for the input. */
  placeholder?: ReactiveValue<string>;

  /** Component identifier override. */
  dataComponent?: string;

  /** Part identifier override. */
  dataPart?: string;
}

export type NumberFieldInputProps<T extends keyof SeidrElementTagNameMap = "input"> = NumberFieldInputOptions<T> &
  Omit<SeidrElementProps<T>, "id" | "type" | "inputMode" | "autocomplete" | "spellcheck" | "placeholder">;

export interface NumberFieldTriggerOptions<T extends keyof SeidrElementTagNameMap = "button"> {
  /**
   * The HTML element tag name to render.
   * @default "button"
   */
  as?: T;

  /**
   * Explicit number field coordinator instance providing reactive state.
   */
  instance?: UseNumberFieldResult;

  /** TabIndex for keyboard focus. Defaults to -1. */
  tabIndex?: ReactiveValue<number>;

  /** Local disabled override. */
  disabled?: ReactiveValue<boolean>;

  /** Component identifier override. */
  dataComponent?: string;

  /** Part identifier override. */
  dataPart?: string;
}

export type NumberFieldIncrementTriggerOptions<T extends keyof SeidrElementTagNameMap = "button"> =
  NumberFieldTriggerOptions<T>;

export type NumberFieldIncrementTriggerProps<T extends keyof SeidrElementTagNameMap = "button"> =
  NumberFieldIncrementTriggerOptions<T> & Omit<SeidrElementProps<T>, "tabIndex" | "disabled">;

export type NumberFieldDecrementTriggerOptions<T extends keyof SeidrElementTagNameMap = "button"> =
  NumberFieldTriggerOptions<T>;

export type NumberFieldDecrementTriggerProps<T extends keyof SeidrElementTagNameMap = "button"> =
  NumberFieldDecrementTriggerOptions<T> & Omit<SeidrElementProps<T>, "tabIndex" | "disabled">;

export interface NumberFieldHiddenInputOptions {
  /**
   * Explicit number field coordinator instance providing reactive state.
   */
  instance?: UseNumberFieldResult;

  /** Component identifier override. */
  dataComponent?: string;

  /** Part identifier override. */
  dataPart?: string;
}

export type NumberFieldHiddenInputProps = NumberFieldHiddenInputOptions & SeidrElementProps<"input">;

export type NumberFieldLabelProps<T extends keyof SeidrElementTagNameMap = "label"> = Omit<
  FormControlLabelProps<T>,
  "instance"
> & {
  instance?: UseNumberFieldResult;
};

export type NumberFieldDescriptionProps<T extends keyof SeidrElementTagNameMap = "div"> = Omit<
  FormControlDescriptionProps<T>,
  "instance"
> & {
  instance?: UseNumberFieldResult;
};

export type NumberFieldErrorMessageProps<T extends keyof SeidrElementTagNameMap = "div"> = Omit<
  FormControlErrorMessageProps<T>,
  "instance"
> & {
  instance?: UseNumberFieldResult;
};

export interface NumberFieldInstance extends UseNumberFieldResult {
  /** Root container element (role="group"). */
  Root: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<NumberFieldRootProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Main interactive text input (role="spinbutton"). */
  Input: <T extends keyof SeidrElementTagNameMap = "input">(
    props?: Omit<NumberFieldInputProps<T>, "instance">,
  ) => SeidrElementTagNameMap[T];

  /** Increment stepper trigger button. */
  IncrementTrigger: <T extends keyof SeidrElementTagNameMap = "button">(
    props?: Omit<NumberFieldIncrementTriggerProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Decrement stepper trigger button. */
  DecrementTrigger: <T extends keyof SeidrElementTagNameMap = "button">(
    props?: Omit<NumberFieldDecrementTriggerProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Hidden input for native HTML form submission. */
  HiddenInput: (props?: Omit<NumberFieldHiddenInputProps, "instance">) => HTMLInputElement;

  /** Accessible label element. */
  Label: <T extends keyof SeidrElementTagNameMap = "label">(
    props?: Omit<NumberFieldLabelProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Accessible description element. */
  Description: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<NumberFieldDescriptionProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Accessible error message element. */
  ErrorMessage: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<NumberFieldErrorMessageProps<T>, "instance">,
    children?: SeidrChild,
  ) => DerivedValue<SeidrElementTagNameMap[T] | null>;
}

export interface NumberFieldOptions<T extends keyof SeidrElementTagNameMap = "div"> extends UseNumberFieldOptions {
  /** The HTML element tag name for the root container. @default "div" */
  as?: T;

  /** Accessible label text or element. */
  label?: SeidrChild;

  /** Accessible description text or element. */
  description?: SeidrChild;

  /** Accessible error message text or element. */
  errorMessage?: SeidrChild;

  /** Placeholder text for the input. */
  placeholder?: ReactiveValue<string>;

  /** Whether to render increment and decrement stepper controls. Defaults to true. */
  controls?: boolean;

  /** Props passed to NumberField.Root. */
  rootProps?: Omit<NumberFieldRootProps<T>, "instance">;

  /** Props passed to NumberField.Input. */
  inputProps?: Omit<NumberFieldInputProps<"input">, "instance">;

  /** Props passed to NumberField.IncrementTrigger. */
  incrementProps?: Omit<NumberFieldIncrementTriggerProps<"button">, "instance">;

  /** Props passed to NumberField.DecrementTrigger. */
  decrementProps?: Omit<NumberFieldDecrementTriggerProps<"button">, "instance">;

  /** Props passed to NumberField.HiddenInput. */
  hiddenInputProps?: Omit<NumberFieldHiddenInputProps, "instance">;

  /** Props passed to NumberField.Label. */
  labelProps?: Omit<NumberFieldLabelProps<"label">, "instance">;

  /** Props passed to NumberField.Description. */
  descriptionProps?: Omit<NumberFieldDescriptionProps<"div">, "instance">;

  /** Props passed to NumberField.ErrorMessage. */
  errorMessageProps?: Omit<NumberFieldErrorMessageProps<"div">, "instance">;
}

export type NumberFieldProps<T extends keyof SeidrElementTagNameMap = "div"> = NumberFieldOptions<T> &
  Omit<SeidrElementProps<T>, keyof UseNumberFieldOptions | "children">;
