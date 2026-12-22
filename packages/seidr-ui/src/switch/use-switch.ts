import {
  createRef,
  createValue,
  type ReactiveValue,
  type SeidrElementProps,
  unwrapValue,
  useId,
} from "@fimbul-works/seidr";
import { useFormControl } from "../form-control/use-form-control.js";
import { useFormResetListener } from "../hooks/use-form-reset-listener.js";
import { useToggleState } from "../hooks/use-toggle-state.js";
import { deriveId, toARIABoolStrict, toDataAttr } from "../utils/reactive.js";
import type { SwitchCombinedDataSet, SwitchDataSet, UseSwitchOptions, UseSwitchResult } from "./types.js";

/**
 * Headless hook providing reactive state, accessibility bindings, and form integration
 * for an accessible Switch component.
 */
export function useSwitch(options: UseSwitchOptions = {}): UseSwitchResult {
  const baseId: ReactiveValue<string> = options.id ?? useId("Switch");

  const formControl = useFormControl({
    id: baseId,
    name: options.name,
    validationState: options.validationState,
    required: options.required,
    disabled: options.disabled,
    readOnly: options.readOnly,
    fieldId: options.fieldId ?? deriveId(baseId, "input"),
  });

  const value: ReactiveValue<string> = options.value ?? "on";

  const toggleState = useToggleState({
    isSelected: options.checked,
    defaultIsSelected: options.defaultChecked ?? false,
    isDisabled: formControl.isDisabled,
    isReadOnly: formControl.isReadOnly,
    onSelectedChange: options.onChange,
  });

  const inputRef = createRef<HTMLInputElement>();
  const rootRef = createRef<HTMLElement>();
  const controlRef = createRef<HTMLElement>();
  const thumbRef = createRef<HTMLElement>();
  const isFocused = createValue(false);

  // Form reset restores initial default checked value
  useFormResetListener(rootRef, () => {
    toggleState.setIsSelected(options.defaultChecked ?? false);
  });

  const switchDataset: SwitchDataSet = {
    dataChecked: toDataAttr(toggleState.isSelected),
  };

  const dataset: SwitchCombinedDataSet = {
    ...formControl.dataset,
    ...switchDataset,
  };

  const fieldProps: SeidrElementProps<"input"> = {
    ...formControl.fieldProps,
    type: "checkbox",
    role: "switch",
    value,
    checked: toggleState.isSelected,
    ariaChecked: toARIABoolStrict(toggleState.isSelected),
    ...switchDataset,
  };

  return {
    id: formControl.id,
    value,
    checked: toggleState.isSelected,
    isChecked: () => unwrapValue(toggleState.isSelected),
    isFocused,
    toggle: () => toggleState.toggle(),
    setChecked: (newChecked: boolean) => toggleState.setIsSelected(newChecked),
    inputRef,
    rootRef,
    controlRef,
    thumbRef,
    formControl,
    dataset,
    fieldProps,
  };
}
