import type { SeidrChild, SeidrElementTagNameMap } from "@fimbul-works/seidr";
import { SwitchControl, type SwitchControlProps } from "./switch-control.js";
import { SwitchDescription, type SwitchDescriptionProps } from "./switch-description.js";
import { SwitchErrorMessage, type SwitchErrorMessageProps } from "./switch-error-message.js";
import { SwitchInput } from "./switch-input.js";
import { SwitchLabel, type SwitchLabelProps } from "./switch-label.js";
import { SwitchRoot, type SwitchRootProps } from "./switch-root.js";
import { SwitchThumb, type SwitchThumbProps } from "./switch-thumb.js";
import type { SwitchInstance, UseSwitchOptions } from "./types.js";
import { useSwitch } from "./use-switch.js";

/**
 * Creates a switch state coordinator instance with pre-bound compound element helpers.
 */
export function createSwitch(options: UseSwitchOptions = {}): SwitchInstance {
  const instance = useSwitch(options);

  return {
    ...instance,
    Root: <T extends keyof SeidrElementTagNameMap = "div">(
      props?: Omit<SwitchRootProps<T>, "instance">,
      children?: SeidrChild,
    ) => SwitchRoot<T>({ instance, ...props } as SwitchRootProps<T>, children),
    Input: (props = {}) => SwitchInput({ instance, ...props }),
    Control: <T extends keyof SeidrElementTagNameMap = "div">(
      props?: Omit<SwitchControlProps<T>, "instance">,
      children?: SeidrChild,
    ) => SwitchControl<T>({ instance, ...props } as SwitchControlProps<T>, children),
    Thumb: <T extends keyof SeidrElementTagNameMap = "div">(
      props?: Omit<SwitchThumbProps<T>, "instance">,
      children?: SeidrChild,
    ) => SwitchThumb<T>({ instance, ...props } as SwitchThumbProps<T>, children),
    Label: <T extends keyof SeidrElementTagNameMap = "label">(
      props?: Omit<SwitchLabelProps<T>, "instance">,
      children?: SeidrChild,
    ) => SwitchLabel<T>({ instance, ...props } as SwitchLabelProps<T>, children),
    Description: <T extends keyof SeidrElementTagNameMap = "div">(
      props?: Omit<SwitchDescriptionProps<T>, "instance">,
      children?: SeidrChild,
    ) => SwitchDescription<T>({ instance, ...props } as SwitchDescriptionProps<T>, children),
    ErrorMessage: <T extends keyof SeidrElementTagNameMap = "div">(
      props?: Omit<SwitchErrorMessageProps<T>, "instance">,
      children?: SeidrChild,
    ) => SwitchErrorMessage<T>({ instance, ...props } as SwitchErrorMessageProps<T>, children),
  };
}
