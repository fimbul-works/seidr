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
import type { FormControlDataSet, UseFormControlOptions, UseFormControlResult } from "../form-control/types.js";
import type { DataAttrValue } from "../utils/dataset.js";
import type { SwitchControlProps } from "./switch-control.js";
import type { SwitchDescriptionProps } from "./switch-description.js";
import type { SwitchErrorMessageProps } from "./switch-error-message.js";
import type { SwitchInputProps } from "./switch-input.js";
import type { SwitchLabelProps } from "./switch-label.js";
import type { SwitchRootProps } from "./switch-root.js";
import type { SwitchThumbProps } from "./switch-thumb.js";

export interface SwitchDataSet {
  /** Applied when the switch is checked. Empty string if true, undefined if false. */
  dataChecked: DataAttrValue;
}

export type SwitchCombinedDataSet = SwitchDataSet & FormControlDataSet;

export interface UseSwitchOptions extends UseFormControlOptions {
  /** The controlled checked state of the switch. */
  checked?: ReactiveValue<boolean>;

  /** The default checked state when initially rendered (uncontrolled). */
  defaultChecked?: boolean;

  /** Event handler called when the checked state changes. */
  onChange?: (checked: boolean) => void;

  /**
   * The value of the switch submitted with an HTML form.
   * Defaults to "on".
   */
  value?: ReactiveValue<string>;
}

export interface UseSwitchResult {
  /** The root ID of the switch. */
  id: ReactiveValue<string>;

  /** The form submission value (defaults to "on"). */
  value: ReactiveValue<string>;

  /** Reactive boolean indicating whether the switch is checked. */
  checked: ObservableValue<boolean>;

  /** Helper getter returning current checked state as a boolean. */
  isChecked: () => boolean;

  /** Reactive boolean indicating whether the native input is focused. */
  isFocused: Value<boolean>;

  /** Toggles the checked state if not disabled or read-only. */
  toggle: () => void;

  /** Explicitly sets the checked state if not disabled or read-only. */
  setChecked: (newChecked: boolean) => void;

  /** Reference to the hidden native `<input>` element. */
  inputRef: Ref<HTMLInputElement>;

  /** Reference to the root container element. */
  rootRef: Ref<HTMLElement>;

  /** Reference to the visual control track element. */
  controlRef: Ref<HTMLElement>;

  /** Reference to the sliding thumb element. */
  thumbRef: Ref<HTMLElement>;

  /** Underlying form control instance managing labeling, description, and validation. */
  formControl: UseFormControlResult;

  /** Combined reactive data-* attributes for Switch and FormControl. */
  dataset: SwitchCombinedDataSet;

  /** Attributes and ARIA bindings to apply to the native input element. */
  fieldProps: SeidrElementProps<"input">;
}

export interface SwitchInstance extends UseSwitchResult {
  /** Pre-bound Switch.Root container. */
  Root: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<SwitchRootProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Pre-bound Switch.Input native hidden element. */
  Input: (props?: Omit<SwitchInputProps, "instance">) => HTMLInputElement;

  /** Pre-bound Switch.Control visual track element. */
  Control: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<SwitchControlProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Pre-bound Switch.Thumb sliding thumb element. */
  Thumb: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<SwitchThumbProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Pre-bound Switch.Label element. */
  Label: <T extends keyof SeidrElementTagNameMap = "label">(
    props?: Omit<SwitchLabelProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Pre-bound Switch.Description element. */
  Description: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<SwitchDescriptionProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Pre-bound Switch.ErrorMessage element. */
  ErrorMessage: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<SwitchErrorMessageProps<T>, "instance">,
    children?: SeidrChild,
  ) => DerivedValue<SeidrElementTagNameMap[T] | null>;
}
