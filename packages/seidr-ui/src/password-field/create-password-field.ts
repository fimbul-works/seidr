import type { DerivedValue, SeidrChild, SeidrElementTagNameMap } from "@fimbul-works/seidr";
import { PasswordFieldControl } from "./password-field-control.js";
import { PasswordFieldDescription } from "./password-field-description.js";
import { PasswordFieldErrorMessage } from "./password-field-error-message.js";
import { PasswordFieldIndicator } from "./password-field-indicator.js";
import { PasswordFieldInput } from "./password-field-input.js";
import { PasswordFieldLabel } from "./password-field-label.js";
import { PasswordFieldRoot } from "./password-field-root.js";
import { PasswordFieldTrigger } from "./password-field-trigger.js";
import type {
  PasswordFieldControlProps,
  PasswordFieldDescriptionProps,
  PasswordFieldErrorMessageProps,
  PasswordFieldIndicatorProps,
  PasswordFieldInputProps,
  PasswordFieldInstance,
  PasswordFieldLabelProps,
  PasswordFieldRootProps,
  PasswordFieldTriggerProps,
  UsePasswordFieldOptions,
} from "./types.js";
import { usePasswordField } from "./use-password-field.js";

/**
 * Creates a fine-grained coordinator for a PasswordField component (Tier 2).
 * Returns reactive state and pre-bound subcomponent factories
 * (Root, Label, Control, Input, Trigger, Indicator, Description, ErrorMessage).
 */
export function createPasswordField(options: UsePasswordFieldOptions = {}): PasswordFieldInstance {
  const instance = usePasswordField(options);

  return {
    ...instance,
    Root: <T extends keyof SeidrElementTagNameMap = "div">(
      props: Omit<PasswordFieldRootProps<T>, "instance"> = {} as Omit<PasswordFieldRootProps<T>, "instance">,
      children?: SeidrChild,
    ): SeidrElementTagNameMap[T] => PasswordFieldRoot({ instance, ...props } as PasswordFieldRootProps<T>, children),

    Label: <T extends keyof SeidrElementTagNameMap = "label">(
      props: Omit<PasswordFieldLabelProps<T>, "instance"> = {} as Omit<PasswordFieldLabelProps<T>, "instance">,
      children?: SeidrChild,
    ): SeidrElementTagNameMap[T] => PasswordFieldLabel({ instance, ...props } as PasswordFieldLabelProps<T>, children),

    Control: <T extends keyof SeidrElementTagNameMap = "div">(
      props: Omit<PasswordFieldControlProps<T>, "instance"> = {} as Omit<PasswordFieldControlProps<T>, "instance">,
      children?: SeidrChild,
    ): SeidrElementTagNameMap[T] =>
      PasswordFieldControl({ instance, ...props } as PasswordFieldControlProps<T>, children),

    Input: <T extends keyof SeidrElementTagNameMap = "input">(
      props: Omit<PasswordFieldInputProps<T>, "instance"> = {} as Omit<PasswordFieldInputProps<T>, "instance">,
    ): SeidrElementTagNameMap[T] => PasswordFieldInput({ instance, ...props } as PasswordFieldInputProps<T>),

    Trigger: <T extends keyof SeidrElementTagNameMap = "button">(
      props: Omit<PasswordFieldTriggerProps<T>, "instance"> = {} as Omit<PasswordFieldTriggerProps<T>, "instance">,
      children?: SeidrChild,
    ): SeidrElementTagNameMap[T] =>
      PasswordFieldTrigger({ instance, ...props } as PasswordFieldTriggerProps<T>, children),

    Indicator: <T extends keyof SeidrElementTagNameMap = "span">(
      props: Omit<PasswordFieldIndicatorProps<T>, "instance"> = {} as Omit<PasswordFieldIndicatorProps<T>, "instance">,
      children?: SeidrChild,
    ): SeidrElementTagNameMap[T] =>
      PasswordFieldIndicator({ instance, ...props } as PasswordFieldIndicatorProps<T>, children),

    Description: <T extends keyof SeidrElementTagNameMap = "div">(
      props: Omit<PasswordFieldDescriptionProps<T>, "instance"> = {} as Omit<
        PasswordFieldDescriptionProps<T>,
        "instance"
      >,
      children?: SeidrChild,
    ): SeidrElementTagNameMap[T] =>
      PasswordFieldDescription({ instance, ...props } as PasswordFieldDescriptionProps<T>, children),

    ErrorMessage: <T extends keyof SeidrElementTagNameMap = "div">(
      props: Omit<PasswordFieldErrorMessageProps<T>, "instance"> = {} as Omit<
        PasswordFieldErrorMessageProps<T>,
        "instance"
      >,
      children?: SeidrChild,
    ): DerivedValue<SeidrElementTagNameMap[T] | null> =>
      PasswordFieldErrorMessage({ instance, ...props } as PasswordFieldErrorMessageProps<T>, children),
  };
}
