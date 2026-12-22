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

export interface UseTextFieldOptions extends UseFormControlOptions {
  /** The controlled string value of the text field. */
  value?: ReactiveValue<string>;

  /** The default string value when initially rendered (uncontrolled). */
  defaultValue?: string;

  /** Event handler called when the value of the text field changes. */
  onChange?: (value: string) => void;
}

export interface UseTextFieldResult {
  /** The unique base identifier for the text field. */
  id: ReactiveValue<string>;

  /** The form control name (or undefined). */
  name: ReactiveValue<string | undefined>;

  /** The reactive string value of the text field. */
  value: ObservableValue<string>;

  /** Current raw text value getter. */
  getValue: () => string;

  /** Sets the text value (guarded against disabled and read-only). */
  setValue: (value: string) => void;

  /** Ref to the input element (if rendered). */
  inputRef: Ref<HTMLInputElement>;

  /** Ref to the textarea element (if rendered). */
  textAreaRef: Ref<HTMLTextAreaElement>;

  /** Ref to the root container element. */
  rootRef: Ref<HTMLElement>;

  /** Event handler to sync native input events to state. */
  onInput: (e: Event) => void;

  /** Underlying form control coordinator. */
  formControl: UseFormControlResult;

  /** Form control dataset (data-valid, data-invalid, data-required, data-disabled, data-readonly). */
  dataset: FormControlDataSet;

  /** Pre-composed reactive props ready to spread on the native input. */
  fieldProps: SeidrElementProps<"input">;
}

export interface TextFieldRootOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  /** The HTML tag to render. Defaults to "div". */
  as?: T;

  /** Explicit instance coordinator providing state. */
  instance?: UseTextFieldResult;

  /** Data component identifier. */
  dataComponent?: string;

  /** Data part identifier. */
  dataPart?: string;
}

export type TextFieldRootProps<T extends keyof SeidrElementTagNameMap = "div"> = TextFieldRootOptions<T> &
  Omit<SeidrElementProps<T>, "onChange">;

export interface TextFieldFieldOptions<T extends keyof SeidrElementTagNameMap> {
  /** The HTML tag to render. */
  as?: T;

  /** Explicit instance coordinator providing state. */
  instance?: UseTextFieldResult;

  /** Optional explicit element id. */
  id?: ReactiveValue<string>;

  /** Native control name attribute. */
  name?: ReactiveValue<string>;

  /** Controlled value of the control. */
  value?: ReactiveValue<string>;

  /** Whether the control is required. */
  required?: ReactiveValue<boolean>;

  /** Whether the control is disabled. */
  disabled?: ReactiveValue<boolean>;

  /** Whether the control is read-only. */
  readOnly?: ReactiveValue<boolean>;

  /** Alias for readOnly. */
  readonly?: ReactiveValue<boolean>;

  /** Data component identifier. */
  dataComponent?: string;

  /** Data part identifier. */
  dataPart?: string;
}

export interface TextFieldInputOptions<T extends keyof SeidrElementTagNameMap = "input">
  extends TextFieldFieldOptions<T> {
  /** Native input type (defaults to "text"). */
  type?: ReactiveValue<string>;
}

export type TextFieldInputProps<T extends keyof SeidrElementTagNameMap = "input"> = TextFieldInputOptions<T> &
  Omit<SeidrElementProps<T>, "id" | "type" | "name" | "value" | "required" | "disabled" | "readOnly">;

export interface TextFieldTextAreaOptions<T extends keyof SeidrElementTagNameMap = "textarea">
  extends TextFieldFieldOptions<T> {
  /** Whether the textarea should adjust its height when the value changes. */
  autoResize?: ReactiveValue<boolean>;

  /** Whether the form should be submitted when the user presses Enter without Shift. */
  submitOnEnter?: ReactiveValue<boolean>;
}

export type TextFieldTextAreaProps<T extends keyof SeidrElementTagNameMap = "textarea"> = TextFieldTextAreaOptions<T> &
  Omit<SeidrElementProps<T>, "id" | "name" | "value" | "required" | "disabled" | "readOnly">;

export type TextFieldLabelProps<T extends keyof SeidrElementTagNameMap = "label"> = Omit<
  FormControlLabelProps<T>,
  "instance"
> & {
  instance?: UseTextFieldResult;
};

export type TextFieldDescriptionProps<T extends keyof SeidrElementTagNameMap = "div"> = Omit<
  FormControlDescriptionProps<T>,
  "instance"
> & {
  instance?: UseTextFieldResult;
};

export type TextFieldErrorMessageProps<T extends keyof SeidrElementTagNameMap = "div"> = Omit<
  FormControlErrorMessageProps<T>,
  "instance"
> & {
  instance?: UseTextFieldResult;
};

export interface TextFieldInstance extends UseTextFieldResult {
  /** Pre-bound TextField.Root container element. */
  Root: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<TextFieldRootProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Pre-bound TextField.Label element. */
  Label: <T extends keyof SeidrElementTagNameMap = "label">(
    props?: Omit<TextFieldLabelProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Pre-bound TextField.Input single-line input element. */
  Input: <T extends keyof SeidrElementTagNameMap = "input">(
    props?: Omit<TextFieldInputProps<T>, "instance">,
  ) => SeidrElementTagNameMap[T];

  /** Pre-bound TextField.TextArea multi-line textarea element. */
  TextArea: <T extends keyof SeidrElementTagNameMap = "textarea">(
    props?: Omit<TextFieldTextAreaProps<T>, "instance">,
  ) => SeidrElementTagNameMap[T];

  /** Pre-bound TextField.Description element. */
  Description: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<TextFieldDescriptionProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Pre-bound TextField.ErrorMessage element. */
  ErrorMessage: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<TextFieldErrorMessageProps<T>, "instance">,
    children?: SeidrChild,
  ) => DerivedValue<SeidrElementTagNameMap[T] | null>;
}

export interface TextFieldOptions<T extends keyof SeidrElementTagNameMap = "div"> extends UseTextFieldOptions {
  /** The HTML tag to render for the root container. Defaults to "div". */
  as?: T;

  /** Visible label text or child element. */
  label?: SeidrChild;

  /** Visible description text or child element. */
  description?: SeidrChild;

  /** Visible error message text or child element. */
  errorMessage?: SeidrChild;

  /** Placeholder text for the input or textarea. */
  placeholder?: ReactiveValue<string>;

  /** Whether to render a multi-line textarea instead of a single-line input. */
  multiline?: boolean;

  /** Whether the textarea should auto-resize to its content height (multiline mode). */
  autoResize?: ReactiveValue<boolean>;

  /** Whether pressing Enter submits the enclosing form (multiline mode). */
  submitOnEnter?: ReactiveValue<boolean>;

  /** Props passed to the Root element. */
  rootProps?: Omit<TextFieldRootProps<T>, "instance">;

  /** Props passed to the Label element. */
  labelProps?: Omit<TextFieldLabelProps<"label">, "instance">;

  /** Props passed to the Input element (single-line mode). */
  inputProps?: Omit<TextFieldInputProps<"input">, "instance">;

  /** Props passed to the TextArea element (multiline mode). */
  textAreaProps?: Omit<TextFieldTextAreaProps<"textarea">, "instance">;

  /** Props passed to the Description element. */
  descriptionProps?: Omit<TextFieldDescriptionProps<"div">, "instance">;

  /** Props passed to the ErrorMessage element. */
  errorMessageProps?: Omit<TextFieldErrorMessageProps<"div">, "instance">;

  /** Additional child elements placed in the Root container. */
  children?: SeidrChild;
}

export type TextFieldProps<T extends keyof SeidrElementTagNameMap = "div"> = TextFieldOptions<T> &
  Omit<SeidrElementProps<T>, keyof UseTextFieldOptions | "children">;
