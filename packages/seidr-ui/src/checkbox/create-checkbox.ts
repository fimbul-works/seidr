import type { SeidrChild, SeidrElementTagNameMap } from "@fimbul-works/seidr";
import { CheckboxControl, type CheckboxControlProps } from "./checkbox-control.js";
import { CheckboxDescription, type CheckboxDescriptionProps } from "./checkbox-description.js";
import { CheckboxErrorMessage, type CheckboxErrorMessageProps } from "./checkbox-error-message.js";
import { CheckboxIndicator, type CheckboxIndicatorProps } from "./checkbox-indicator.js";
import { CheckboxInput } from "./checkbox-input.js";
import { CheckboxLabel, type CheckboxLabelProps } from "./checkbox-label.js";
import { CheckboxRoot, type CheckboxRootProps } from "./checkbox-root.js";
import type { CheckboxInstance, UseCheckboxOptions } from "./types.js";
import { useCheckbox } from "./use-checkbox.js";

/**
 * Creates a checkbox state coordinator instance with pre-bound compound element helpers.
 */
export function createCheckbox(options: UseCheckboxOptions = {}): CheckboxInstance {
  const instance = useCheckbox(options);

  return {
    ...instance,
    Root: <T extends keyof SeidrElementTagNameMap = "div">(
      props?: Omit<CheckboxRootProps<T>, "instance">,
      children?: SeidrChild,
    ) => CheckboxRoot<T>({ instance, ...props } as CheckboxRootProps<T>, children),
    Input: (props = {}) => CheckboxInput({ instance, ...props }),
    Control: <T extends keyof SeidrElementTagNameMap = "div">(
      props?: Omit<CheckboxControlProps<T>, "instance">,
      children?: SeidrChild,
    ) => CheckboxControl<T>({ instance, ...props } as CheckboxControlProps<T>, children),
    Indicator: <T extends keyof SeidrElementTagNameMap = "div">(
      props?: Omit<CheckboxIndicatorProps<T>, "instance">,
      children?: SeidrChild,
    ) => CheckboxIndicator<T>({ instance, ...props } as CheckboxIndicatorProps<T>, children),
    Label: <T extends keyof SeidrElementTagNameMap = "label">(
      props?: Omit<CheckboxLabelProps<T>, "instance">,
      children?: SeidrChild,
    ) => CheckboxLabel<T>({ instance, ...props } as CheckboxLabelProps<T>, children),
    Description: <T extends keyof SeidrElementTagNameMap = "div">(
      props?: Omit<CheckboxDescriptionProps<T>, "instance">,
      children?: SeidrChild,
    ) => CheckboxDescription<T>({ instance, ...props } as CheckboxDescriptionProps<T>, children),
    ErrorMessage: <T extends keyof SeidrElementTagNameMap = "div">(
      props?: Omit<CheckboxErrorMessageProps<T>, "instance">,
      children?: SeidrChild,
    ) => CheckboxErrorMessage<T>({ instance, ...props } as CheckboxErrorMessageProps<T>, children),
  };
}
