import { isUndef } from "@fimbul-works/hvat";
import { $, createComponent, type SeidrElementTagNameMap } from "@fimbul-works/seidr";
import { DATA_COMPONENT_NUMBER_FIELD, DATA_PART_CONTROLS, DATA_PART_GROUP } from "../constants.js";
import { createNumberField } from "./create-number-field.js";
import type { NumberFieldProps, NumberFieldRootProps } from "./types.js";

/**
 * Unified all-in-one NumberField component (Tier 1).
 * Composes a numeric spinbutton input with optional increment/decrement triggers,
 * hidden form submission input, label, description, and error message.
 */
export const NumberField = createComponent(
  <T extends keyof SeidrElementTagNameMap = "div">(
    props: NumberFieldProps<T> = {} as NumberFieldProps<T>,
  ): SeidrElementTagNameMap[T] => {
    const {
      as = "div" as T,
      id,
      name,
      validationState,
      required,
      disabled,
      readOnly,
      fieldId,
      value,
      defaultValue,
      onChange,
      rawValue,
      onRawValueChange,
      minValue,
      maxValue,
      step,
      largeStep,
      changeOnWheel,
      format,
      formatOptions,
      locale,
      allowedInput,
      textValue,
      label,
      description,
      errorMessage,
      placeholder,
      controls = true,
      rootProps = {},
      inputProps = {},
      incrementProps = {},
      decrementProps = {},
      hiddenInputProps = {},
      labelProps = {},
      descriptionProps = {},
      errorMessageProps = {},
      ...restProps
    } = props;

    const nf = createNumberField({
      id,
      name,
      validationState,
      required,
      disabled,
      readOnly,
      fieldId,
      value,
      defaultValue,
      onChange,
      rawValue,
      onRawValueChange,
      minValue,
      maxValue,
      step,
      largeStep,
      changeOnWheel,
      format,
      formatOptions,
      locale,
      allowedInput,
      textValue,
    });

    const defaultControls = controls
      ? $(
          "div",
          {
            dataComponent: DATA_COMPONENT_NUMBER_FIELD,
            dataPart: DATA_PART_CONTROLS,
          },
          [nf.DecrementTrigger(decrementProps), nf.IncrementTrigger(incrementProps)],
        )
      : null;

    const defaultGroup = $(
      "div",
      {
        dataComponent: DATA_COMPONENT_NUMBER_FIELD,
        dataPart: DATA_PART_GROUP,
      },
      [nf.Input({ placeholder, ...inputProps }), defaultControls],
    );

    return nf.Root({ as, ...restProps, ...rootProps } as Omit<NumberFieldRootProps<T>, "instance">, [
      !isUndef(label) ? nf.Label(labelProps, label) : null,
      defaultGroup,
      nf.HiddenInput(hiddenInputProps),
      !isUndef(description) ? nf.Description(descriptionProps, description) : null,
      !isUndef(errorMessage) ? nf.ErrorMessage(errorMessageProps, errorMessage) : null,
    ]);
  },
  "NumberField",
);
