import { createRef, type ReactiveARIAMixin, type ReactiveValue, unwrapValue, useId } from "@fimbul-works/seidr";
import { useFormControl } from "../form-control/use-form-control.js";
import { useFormResetListener } from "../hooks/use-form-reset-listener.js";
import { createControlledValue } from "../utils/controlled.js";
import { toARIABool, toReadOnlyReactive } from "../utils/reactive.js";
import type { RadioGroupDataSet, RadioGroupOrientation, UseRadioGroupOptions, UseRadioGroupResult } from "./types.js";

/**
 * Headless hook providing reactive state, WAI-ARIA coordination, and form control
 * bindings for an accessible RadioGroup component.
 */
export function useRadioGroup(options: UseRadioGroupOptions = {}): UseRadioGroupResult {
  const baseId: ReactiveValue<string> = options.id ?? useId("RadioGroup");
  const orientation: ReactiveValue<RadioGroupOrientation> = options.orientation ?? "vertical";
  const name: ReactiveValue<string> = options.name ?? baseId;
  const defaultValue = options.defaultValue ?? "";

  const formControl = useFormControl({
    id: baseId,
    name,
    validationState: options.validationState,
    required: options.required,
    disabled: options.disabled,
    readOnly: options.readOnly,
  });

  const isBlocked = () => unwrapValue(formControl.isReadOnly) || unwrapValue(formControl.isDisabled);

  const valueControl = createControlledValue<string>({
    value: options.value,
    defaultValue,
    onChange: options.onChange,
    isBlocked,
  });

  const rootRef = createRef<HTMLElement>();

  const syncNativeInputs = (nextValue: string) => {
    const root = rootRef();
    if (!root) return;
    const inputs = root.querySelectorAll("input");
    for (const el of inputs) {
      const radio = el as HTMLInputElement;
      if (radio.type === "radio") {
        radio.checked = radio.value === nextValue;
      }
    }
  };

  const isDefaultValue = (val: string) => val === defaultValue;
  const isSelectedValue = (val: string) => val === valueControl.get();

  const setSelectedValue = (newValue: string) => {
    if (isBlocked()) {
      return;
    }

    valueControl.setValue(newValue);
    syncNativeInputs(valueControl.get());
  };

  // When form resets, restore initial default value (bypasses disabled/readOnly guard)
  useFormResetListener(rootRef, () => {
    valueControl.reset(defaultValue);
    syncNativeInputs(valueControl.get());
  });

  const dataset: RadioGroupDataSet = {
    ...formControl.dataset,
  };

  const ariaProps: ReactiveARIAMixin = {
    role: "radiogroup",
    ariaOrientation: orientation,
    ariaInvalid: toARIABool(formControl.isInvalid),
    ariaRequired: toARIABool(formControl.isRequired),
    ariaDisabled: toARIABool(formControl.isDisabled),
    ariaReadOnly: toARIABool(formControl.isReadOnly),
    ariaLabelledBy: formControl.ariaLabelledBy,
    ariaDescribedBy: formControl.ariaDescribedBy,
  };

  return {
    id: formControl.id,
    name: formControl.name,
    value: toReadOnlyReactive(valueControl.value),
    selectedValue: valueControl.get,
    orientation,
    setSelectedValue,
    isDefaultValue,
    isSelectedValue,
    rootRef,
    formControl,
    dataset,
    ariaProps,
  };
}
