import { isUndef } from "@fimbul-works/hvat";
import { createComponent, type SeidrElementTagNameMap } from "@fimbul-works/seidr";
import { createPasswordField } from "./create-password-field.js";
import type { PasswordFieldProps, PasswordFieldRootProps } from "./types.js";

/**
 * Unified all-in-one PasswordField component (Tier 1).
 * Coordinates a password input with clear-text toggle button, label, description, and error message.
 */
export const PasswordField = createComponent(
  <T extends keyof SeidrElementTagNameMap = "div">(
    props: PasswordFieldProps<T> = {} as PasswordFieldProps<T>,
  ): SeidrElementTagNameMap[T] => {
    const {
      as = "div" as T,
      id,
      name,
      value,
      defaultValue,
      onChange,
      onInput,
      visible,
      defaultVisible,
      onVisibilityChange,
      translations,
      validationState,
      required,
      disabled,
      readOnly,
      fieldId,
      label,
      description,
      errorMessage,
      placeholder,
      autoComplete,
      autocomplete,
      showToggle = true,
      visibleContent,
      hiddenContent,
      rootProps = {},
      labelProps = {},
      controlProps = {},
      inputProps = {},
      triggerProps = {},
      indicatorProps = {},
      descriptionProps = {},
      errorMessageProps = {},
      children,
      ...restProps
    } = props;

    const instance = createPasswordField({
      id,
      name,
      value,
      defaultValue,
      onChange,
      onInput,
      visible,
      defaultVisible,
      onVisibilityChange,
      translations,
      validationState,
      required,
      disabled,
      readOnly,
      fieldId,
    });

    const effectiveAutoComplete = autocomplete ?? autoComplete;

    const controlChildren = [
      instance.Input({
        ...(!isUndef(placeholder) ? { placeholder } : {}),
        ...(!isUndef(effectiveAutoComplete) ? { autocomplete: effectiveAutoComplete } : {}),
        ...inputProps,
      }),
      showToggle
        ? instance.Trigger(triggerProps, instance.Indicator({ visibleContent, hiddenContent, ...indicatorProps }))
        : null,
    ];

    return instance.Root({ as, ...restProps, ...rootProps } as Omit<PasswordFieldRootProps<T>, "instance">, [
      !isUndef(label) ? instance.Label(labelProps, label) : null,
      instance.Control(controlProps, controlChildren),
      !isUndef(description) ? instance.Description(descriptionProps, description) : null,
      !isUndef(errorMessage) ? instance.ErrorMessage(errorMessageProps, errorMessage) : null,
      children,
    ]);
  },
  "PasswordField",
);
