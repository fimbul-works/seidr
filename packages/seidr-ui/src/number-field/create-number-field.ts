import type { DerivedValue, SeidrChild, SeidrElementTagNameMap } from "@fimbul-works/seidr";
import { NumberFieldDecrementTrigger } from "./number-field-decrement-trigger.js";
import { NumberFieldDescription } from "./number-field-description.js";
import { NumberFieldErrorMessage } from "./number-field-error-message.js";
import { NumberFieldHiddenInput } from "./number-field-hidden-input.js";
import { NumberFieldIncrementTrigger } from "./number-field-increment-trigger.js";
import { NumberFieldInput } from "./number-field-input.js";
import { NumberFieldLabel } from "./number-field-label.js";
import { NumberFieldRoot } from "./number-field-root.js";
import type {
  NumberFieldDecrementTriggerProps,
  NumberFieldDescriptionProps,
  NumberFieldErrorMessageProps,
  NumberFieldHiddenInputProps,
  NumberFieldIncrementTriggerProps,
  NumberFieldInputProps,
  NumberFieldInstance,
  NumberFieldLabelProps,
  NumberFieldRootProps,
  UseNumberFieldOptions,
} from "./types.js";
import { useNumberField } from "./use-number-field.js";

/**
 * Creates a NumberField state coordinator instance with pre-bound compound element helpers (Tier 2).
 */
export function createNumberField(options: UseNumberFieldOptions = {}): NumberFieldInstance {
  const instance = useNumberField(options);

  return {
    ...instance,
    Root: <T extends keyof SeidrElementTagNameMap = "div">(
      props: Omit<NumberFieldRootProps<T>, "instance"> = {} as Omit<NumberFieldRootProps<T>, "instance">,
      children?: SeidrChild,
    ): SeidrElementTagNameMap[T] => NumberFieldRoot({ instance, ...props } as NumberFieldRootProps<T>, children),

    Input: <T extends keyof SeidrElementTagNameMap = "input">(
      props: Omit<NumberFieldInputProps<T>, "instance"> = {} as Omit<NumberFieldInputProps<T>, "instance">,
    ): SeidrElementTagNameMap[T] => NumberFieldInput({ instance, ...props } as NumberFieldInputProps<T>),

    IncrementTrigger: <T extends keyof SeidrElementTagNameMap = "button">(
      props: Omit<NumberFieldIncrementTriggerProps<T>, "instance"> = {} as Omit<
        NumberFieldIncrementTriggerProps<T>,
        "instance"
      >,
      children?: SeidrChild,
    ): SeidrElementTagNameMap[T] =>
      NumberFieldIncrementTrigger({ instance, ...props } as NumberFieldIncrementTriggerProps<T>, children),

    DecrementTrigger: <T extends keyof SeidrElementTagNameMap = "button">(
      props: Omit<NumberFieldDecrementTriggerProps<T>, "instance"> = {} as Omit<
        NumberFieldDecrementTriggerProps<T>,
        "instance"
      >,
      children?: SeidrChild,
    ): SeidrElementTagNameMap[T] =>
      NumberFieldDecrementTrigger({ instance, ...props } as NumberFieldDecrementTriggerProps<T>, children),

    HiddenInput: (props: Omit<NumberFieldHiddenInputProps, "instance"> = {}): HTMLInputElement =>
      NumberFieldHiddenInput({ instance, ...props }),

    Label: <T extends keyof SeidrElementTagNameMap = "label">(
      props: Omit<NumberFieldLabelProps<T>, "instance"> = {} as Omit<NumberFieldLabelProps<T>, "instance">,
      children?: SeidrChild,
    ): SeidrElementTagNameMap[T] => NumberFieldLabel({ instance, ...props } as NumberFieldLabelProps<T>, children),

    Description: <T extends keyof SeidrElementTagNameMap = "div">(
      props: Omit<NumberFieldDescriptionProps<T>, "instance"> = {} as Omit<NumberFieldDescriptionProps<T>, "instance">,
      children?: SeidrChild,
    ): SeidrElementTagNameMap[T] =>
      NumberFieldDescription({ instance, ...props } as NumberFieldDescriptionProps<T>, children),

    ErrorMessage: <T extends keyof SeidrElementTagNameMap = "div">(
      props: Omit<NumberFieldErrorMessageProps<T>, "instance"> = {} as Omit<
        NumberFieldErrorMessageProps<T>,
        "instance"
      >,
      children?: SeidrChild,
    ): DerivedValue<SeidrElementTagNameMap[T] | null> =>
      NumberFieldErrorMessage({ instance, ...props } as NumberFieldErrorMessageProps<T>, children),
  };
}
