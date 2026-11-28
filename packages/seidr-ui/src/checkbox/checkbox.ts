import { isUndef } from "@fimbul-works/hvat";
import { createComponent, type ReactiveValue, type SeidrChild } from "@fimbul-works/seidr";
import type { CheckboxControlProps } from "./checkbox-control.js";
import type { CheckboxDescriptionProps } from "./checkbox-description.js";
import type { CheckboxErrorMessageProps } from "./checkbox-error-message.js";
import type { CheckboxIndicatorProps } from "./checkbox-indicator.js";
import type { CheckboxInputProps } from "./checkbox-input.js";
import type { CheckboxLabelProps } from "./checkbox-label.js";
import type { CheckboxRootProps } from "./checkbox-root.js";
import { createCheckbox } from "./create-checkbox.js";
import type { UseCheckboxOptions } from "./types.js";

export interface CheckboxProps extends UseCheckboxOptions {
  /** Optional class name for the root container. */
  className?: ReactiveValue<string>;

  /** Accessible label text or element. */
  label?: SeidrChild;

  /** Optional description text or element. */
  description?: SeidrChild;

  /** Optional error message text or element. */
  errorMessage?: SeidrChild;

  /** Optional custom indicator element. Defaults to checkmark. */
  indicator?: SeidrChild;

  /** Props passed to Checkbox.Root. */
  rootProps?: Omit<CheckboxRootProps, "instance">;

  /** Props passed to Checkbox.Input. */
  inputProps?: Omit<CheckboxInputProps, "instance">;

  /** Props passed to Checkbox.Control. */
  controlProps?: Omit<CheckboxControlProps, "instance">;

  /** Props passed to Checkbox.Indicator. */
  indicatorProps?: Omit<CheckboxIndicatorProps, "instance">;

  /** Props passed to Checkbox.Label. */
  labelProps?: Omit<CheckboxLabelProps, "instance">;

  /** Props passed to Checkbox.Description. */
  descriptionProps?: Omit<CheckboxDescriptionProps, "instance">;

  /** Props passed to Checkbox.ErrorMessage. */
  errorMessageProps?: Omit<CheckboxErrorMessageProps, "instance">;
}

/**
 * Checkbox component.
 */
export const Checkbox = createComponent((props: CheckboxProps = {}) => {
  const {
    className,
    label,
    description,
    errorMessage,
    indicator,
    rootProps = {},
    inputProps = {},
    controlProps = {},
    indicatorProps = {},
    labelProps = {},
    descriptionProps = {},
    errorMessageProps = {},
    ...checkboxOptions
  } = props;

  const cb = createCheckbox(checkboxOptions);

  return cb.Root({ className, ...rootProps }, [
    cb.Input(inputProps),
    cb.Control(controlProps, cb.Indicator(indicatorProps, isUndef(indicator) ? "✓" : indicator)),
    !isUndef(label) ? cb.Label(labelProps, label) : null,
    !isUndef(description) ? cb.Description(descriptionProps, description) : null,
    !isUndef(errorMessage) ? cb.ErrorMessage(errorMessageProps, errorMessage) : null,
  ]);
}, "Checkbox");
