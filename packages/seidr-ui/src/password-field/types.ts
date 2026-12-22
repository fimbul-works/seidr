import type {
  DerivedValue,
  ObservableValue,
  ReactiveValue,
  Ref,
  SeidrChild,
  SeidrElementProps,
  SeidrElementTagNameMap,
} from "@fimbul-works/seidr";
import type { ButtonProps } from "../button.js";
import type { FormControlDescriptionProps } from "../form-control/form-control-description.js";
import type { FormControlErrorMessageProps } from "../form-control/form-control-error-message.js";
import type { FormControlLabelProps } from "../form-control/form-control-label.js";
import type { FormControlDataSet, UseFormControlOptions, UseFormControlResult } from "../form-control/types.js";
import type { DataAttrValue } from "../utils/dataset.js";

export type { ValidationState } from "../form-control/types.js";

/** Localized accessibility labels for the PasswordField visibility trigger. */
export interface PasswordFieldTranslations {
  /** Accessible label for the trigger when the password is hidden. Defaults to "Show password". */
  showPassword?: string;

  /** Accessible label for the trigger when the password is visible. Defaults to "Hide password". */
  hidePassword?: string;
}

/** Reactive dataset attributes emitted by PasswordField parts. */
export interface PasswordFieldDataSet extends FormControlDataSet {
  /** Present (`""`) when the password is in visible clear-text mode (`type="text"`). */
  dataVisible: DataAttrValue;
}

export interface UsePasswordFieldOptions extends UseFormControlOptions {
  /** The controlled string value of the password field. */
  value?: ReactiveValue<string>;

  /** The default string value when initially rendered (uncontrolled). */
  defaultValue?: string;

  /** Event handler called when the value of the password field changes. */
  onChange?: (value: string) => void;

  /**
   * Event handler called on every user input event with the latest string value and raw DOM Event.
   * Useful for live password-strength warnings alongside `seidr-form`'s `onChange` binding.
   */
  onInput?: (value: string, event: Event) => void;

  /** Controlled visibility state (`true` = clear-text `type="text"`, `false` = masked `type="password"`). */
  visible?: ReactiveValue<boolean>;

  /** Initial visibility state when uncontrolled. Defaults to `false`. */
  defaultVisible?: boolean;

  /** Event handler called whenever the password visibility state changes. */
  onVisibilityChange?: (visible: boolean) => void;

  /** Localized accessibility labels for the visibility toggle trigger. */
  translations?: PasswordFieldTranslations;
}

export interface UsePasswordFieldResult {
  /** The unique base identifier for the password field. */
  id: ReactiveValue<string>;

  /** The form control name (or undefined). */
  name: ReactiveValue<string | undefined>;

  /** The reactive string value of the password field (read-only observable). */
  value: ObservableValue<string>;

  /** Current raw password value getter. */
  getValue: () => string;

  /** Sets the password value (guarded against disabled and read-only). */
  setValue: (value: string) => void;

  /** Whether the password is currently visible in clear-text mode (forced `false` when read-only). */
  isVisible: DerivedValue<boolean>;

  /** Current visibility getter. */
  getVisible: () => boolean;

  /** Sets visibility state (guarded against disabled and read-only). */
  setVisible: (visible: boolean) => void;

  /** Toggles visibility state (guarded against disabled and read-only). */
  toggleVisibility: () => void;

  /** Derived native input type (`"text"` when visible, `"password"` when hidden). */
  inputType: DerivedValue<"text" | "password">;

  /** Resolved accessibility translations for the toggle trigger. */
  translations: Required<PasswordFieldTranslations>;

  /** Ref to the input element. */
  inputRef: Ref<HTMLInputElement>;

  /** Ref to the root container element. */
  rootRef: Ref<HTMLElement>;

  /** Ref to the control container element. */
  controlRef: Ref<HTMLElement>;

  /** Ref to the visibility toggle trigger element. */
  triggerRef: Ref<HTMLElement>;

  /** Event handler to sync native input events to state. */
  onInput: (e: Event) => void;

  /** Underlying form control coordinator. */
  formControl: UseFormControlResult;

  /** PasswordField dataset (FormControl flags + `data-visible`). */
  dataset: PasswordFieldDataSet;

  /** Pre-composed reactive props ready to spread on a native `<input>`. */
  fieldProps: SeidrElementProps<"input">;
}

export interface PasswordFieldRootOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  /** The HTML tag to render. Defaults to "div". */
  as?: T;

  /** Explicit instance coordinator providing state. */
  instance?: UsePasswordFieldResult;

  /** Data component identifier. */
  dataComponent?: string;

  /** Data part identifier. */
  dataPart?: string;
}

export type PasswordFieldRootProps<T extends keyof SeidrElementTagNameMap = "div"> = PasswordFieldRootOptions<T> &
  Omit<SeidrElementProps<T>, "onChange">;

export interface PasswordFieldControlOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  /** The HTML tag to render. Defaults to "div". */
  as?: T;

  /** Explicit instance coordinator providing state. */
  instance?: UsePasswordFieldResult;

  /** Data component identifier. */
  dataComponent?: string;

  /** Data part identifier. */
  dataPart?: string;
}

export type PasswordFieldControlProps<T extends keyof SeidrElementTagNameMap = "div"> = PasswordFieldControlOptions<T> &
  SeidrElementProps<T>;

export interface PasswordFieldInputOptions<T extends keyof SeidrElementTagNameMap = "input"> {
  /** The HTML tag to render. Defaults to "input". */
  as?: T;

  /** Explicit instance coordinator providing state. */
  instance?: UsePasswordFieldResult;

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

  /** Autocomplete hint (defaults to "current-password"). */
  autocomplete?: ReactiveValue<string>;

  /** CamelCase alias for `autocomplete`. */
  autoComplete?: ReactiveValue<string>;

  /** Autocapitalize hint (defaults to "none"). */
  autocapitalize?: ReactiveValue<string>;

  /** CamelCase alias for `autocapitalize`. */
  autoCapitalize?: ReactiveValue<string>;

  /** Spellcheck flag (defaults to `false`). */
  spellcheck?: ReactiveValue<boolean>;

  /** CamelCase alias for `spellcheck`. */
  spellCheck?: ReactiveValue<boolean>;

  /** Data component identifier. */
  dataComponent?: string;

  /** Data part identifier. */
  dataPart?: string;
}

export type PasswordFieldInputProps<T extends keyof SeidrElementTagNameMap = "input"> = PasswordFieldInputOptions<T> &
  Omit<
    SeidrElementProps<T>,
    | "id"
    | "type"
    | "name"
    | "value"
    | "required"
    | "disabled"
    | "readOnly"
    | "autocomplete"
    | "autocapitalize"
    | "spellcheck"
  >;

export interface PasswordFieldTriggerOptions<T extends keyof SeidrElementTagNameMap = "button"> {
  /** The HTML tag to render. Defaults to "button". */
  as?: T;

  /** Explicit instance coordinator providing state. */
  instance?: UsePasswordFieldResult;

  /** Data component identifier. */
  dataComponent?: string;

  /** Data part identifier. */
  dataPart?: string;
}

export type PasswordFieldTriggerProps<T extends keyof SeidrElementTagNameMap = "button"> =
  PasswordFieldTriggerOptions<T> & Omit<ButtonProps<T>, "ariaPressed" | "dataPressed">;

export interface PasswordFieldIndicatorOptions<T extends keyof SeidrElementTagNameMap = "span"> {
  /** The HTML tag to render. Defaults to "span". */
  as?: T;

  /** Explicit instance coordinator providing state. */
  instance?: UsePasswordFieldResult;

  /** Content displayed when the password is visible (clear-text mode). Defaults to "Hide". */
  visibleContent?: SeidrChild;

  /** Content displayed when the password is hidden (masked mode). Defaults to "Show". */
  hiddenContent?: SeidrChild;

  /** Data component identifier. */
  dataComponent?: string;

  /** Data part identifier. */
  dataPart?: string;
}

export type PasswordFieldIndicatorProps<T extends keyof SeidrElementTagNameMap = "span"> =
  PasswordFieldIndicatorOptions<T> & SeidrElementProps<T>;

export type PasswordFieldLabelProps<T extends keyof SeidrElementTagNameMap = "label"> = Omit<
  FormControlLabelProps<T>,
  "instance"
> & {
  instance?: UsePasswordFieldResult;
};

export type PasswordFieldDescriptionProps<T extends keyof SeidrElementTagNameMap = "div"> = Omit<
  FormControlDescriptionProps<T>,
  "instance"
> & {
  instance?: UsePasswordFieldResult;
};

export type PasswordFieldErrorMessageProps<T extends keyof SeidrElementTagNameMap = "div"> = Omit<
  FormControlErrorMessageProps<T>,
  "instance"
> & {
  instance?: UsePasswordFieldResult;
};

export interface PasswordFieldInstance extends UsePasswordFieldResult {
  /** Pre-bound PasswordField.Root container element. */
  Root: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<PasswordFieldRootProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Pre-bound PasswordField.Label element. */
  Label: <T extends keyof SeidrElementTagNameMap = "label">(
    props?: Omit<PasswordFieldLabelProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Pre-bound PasswordField.Control container element grouping Input and Trigger. */
  Control: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<PasswordFieldControlProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Pre-bound PasswordField.Input password/text input element. */
  Input: <T extends keyof SeidrElementTagNameMap = "input">(
    props?: Omit<PasswordFieldInputProps<T>, "instance">,
  ) => SeidrElementTagNameMap[T];

  /** Pre-bound PasswordField.Trigger visibility toggle button. */
  Trigger: <T extends keyof SeidrElementTagNameMap = "button">(
    props?: Omit<PasswordFieldTriggerProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Pre-bound PasswordField.Indicator element inside the toggle trigger. */
  Indicator: <T extends keyof SeidrElementTagNameMap = "span">(
    props?: Omit<PasswordFieldIndicatorProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Pre-bound PasswordField.Description element. */
  Description: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<PasswordFieldDescriptionProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Pre-bound PasswordField.ErrorMessage element. */
  ErrorMessage: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<PasswordFieldErrorMessageProps<T>, "instance">,
    children?: SeidrChild,
  ) => DerivedValue<SeidrElementTagNameMap[T] | null>;
}

export interface PasswordFieldOptions<T extends keyof SeidrElementTagNameMap = "div"> extends UsePasswordFieldOptions {
  /** The HTML tag to render for the root container. Defaults to "div". */
  as?: T;

  /** Visible label text or child element. */
  label?: SeidrChild;

  /** Visible description text or child element. */
  description?: SeidrChild;

  /** Visible error message text or child element. */
  errorMessage?: SeidrChild;

  /** Placeholder text for the input. */
  placeholder?: ReactiveValue<string>;

  /** Autocomplete hint for the input (defaults to "current-password"). */
  autoComplete?: ReactiveValue<string>;

  /** Autocomplete hint for the input (native lowercase alias). */
  autocomplete?: ReactiveValue<string>;

  /** Whether to render the visibility toggle Trigger button next to the Input. Defaults to `true`. */
  showToggle?: boolean;

  /** Content rendered inside the toggle Indicator when the password is visible. Defaults to "Hide". */
  visibleContent?: SeidrChild;

  /** Content rendered inside the toggle Indicator when the password is hidden. Defaults to "Show". */
  hiddenContent?: SeidrChild;

  /** Props passed to the Root element. */
  rootProps?: Omit<PasswordFieldRootProps<T>, "instance">;

  /** Props passed to the Label element. */
  labelProps?: Omit<PasswordFieldLabelProps<"label">, "instance">;

  /** Props passed to the Control wrapper element. */
  controlProps?: Omit<PasswordFieldControlProps<"div">, "instance">;

  /** Props passed to the Input element. */
  inputProps?: Omit<PasswordFieldInputProps<"input">, "instance">;

  /** Props passed to the visibility Trigger button. */
  triggerProps?: Omit<PasswordFieldTriggerProps<"button">, "instance">;

  /** Props passed to the Indicator element inside the Trigger button. */
  indicatorProps?: Omit<PasswordFieldIndicatorProps<"span">, "instance">;

  /** Props passed to the Description element. */
  descriptionProps?: Omit<PasswordFieldDescriptionProps<"div">, "instance">;

  /** Props passed to the ErrorMessage element. */
  errorMessageProps?: Omit<PasswordFieldErrorMessageProps<"div">, "instance">;

  /** Additional child elements placed in the Root container. */
  children?: SeidrChild;
}

export type PasswordFieldProps<T extends keyof SeidrElementTagNameMap = "div"> = PasswordFieldOptions<T> &
  Omit<SeidrElementProps<T>, keyof UsePasswordFieldOptions | "children">;
