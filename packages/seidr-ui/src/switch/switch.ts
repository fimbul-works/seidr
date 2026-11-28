import { isUndef } from "@fimbul-works/hvat";
import { createComponent, type ReactiveValue, type SeidrChild } from "@fimbul-works/seidr";
import { createSwitch } from "./create-switch.js";
import type { SwitchControlProps } from "./switch-control.js";
import type { SwitchDescriptionProps } from "./switch-description.js";
import type { SwitchErrorMessageProps } from "./switch-error-message.js";
import type { SwitchInputProps } from "./switch-input.js";
import type { SwitchLabelProps } from "./switch-label.js";
import type { SwitchRootProps } from "./switch-root.js";
import type { SwitchThumbProps } from "./switch-thumb.js";
import type { UseSwitchOptions } from "./types.js";

export interface SwitchProps extends UseSwitchOptions {
  /** Optional class name for the root container. */
  className?: ReactiveValue<string>;

  /** Accessible label text or element. */
  label?: SeidrChild;

  /** Optional description text or element. */
  description?: SeidrChild;

  /** Optional error message text or element. */
  errorMessage?: SeidrChild;

  /** Optional custom thumb element or content. */
  thumb?: SeidrChild;

  /** Props passed to Switch.Root. */
  rootProps?: Omit<SwitchRootProps, "instance">;

  /** Props passed to Switch.Input. */
  inputProps?: Omit<SwitchInputProps, "instance">;

  /** Props passed to Switch.Control. */
  controlProps?: Omit<SwitchControlProps, "instance">;

  /** Props passed to Switch.Thumb. */
  thumbProps?: Omit<SwitchThumbProps, "instance">;

  /** Props passed to Switch.Label. */
  labelProps?: Omit<SwitchLabelProps, "instance">;

  /** Props passed to Switch.Description. */
  descriptionProps?: Omit<SwitchDescriptionProps, "instance">;

  /** Props passed to Switch.ErrorMessage. */
  errorMessageProps?: Omit<SwitchErrorMessageProps, "instance">;
}

/**
 * Unified all-in-one Switch component.
 * Creates an accessible switch with full WAI-ARIA and form-control integration in one call.
 */
export const Switch = createComponent((props: SwitchProps = {}) => {
  const {
    className,
    label,
    description,
    errorMessage,
    thumb,
    rootProps = {},
    inputProps = {},
    controlProps = {},
    thumbProps = {},
    labelProps = {},
    descriptionProps = {},
    errorMessageProps = {},
    ...switchOptions
  } = props;

  const sw = createSwitch(switchOptions);

  return sw.Root({ className, ...rootProps }, [
    sw.Input(inputProps),
    sw.Control(controlProps, sw.Thumb(thumbProps, thumb)),
    !isUndef(label) ? sw.Label(labelProps, label) : null,
    !isUndef(description) ? sw.Description(descriptionProps, description) : null,
    !isUndef(errorMessage) ? sw.ErrorMessage(errorMessageProps, errorMessage) : null,
  ]);
}, "Switch");
