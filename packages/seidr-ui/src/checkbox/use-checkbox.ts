import {
  createRef,
  createValue,
  inClient,
  isValue,
  onMounted,
  type ReactiveValue,
  type SeidrElementProps,
  unwrapValue,
  useId,
} from "@fimbul-works/seidr";
import { useFormControl } from "../form-control/use-form-control.js";
import { useFormResetListener } from "../hooks/use-form-reset-listener.js";
import { useToggleState } from "../hooks/use-toggle-state.js";
import { deriveId, toDataAttr } from "../utils/reactive.js";
import type { CheckboxCombinedDataSet, CheckboxDataSet, UseCheckboxOptions, UseCheckboxResult } from "./types.js";

/**
 * Headless hook providing reactive state, accessibility bindings, and form integration
 * for an accessible Checkbox component.
 */
export function useCheckbox(options: UseCheckboxOptions = {}): UseCheckboxResult {
  const baseId: ReactiveValue<string> = options.id ?? useId("Checkbox");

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
  const indeterminate: ReactiveValue<boolean> = options.indeterminate ?? false;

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
  const isFocused = createValue(false);

  // Form reset restores initial default checked value
  useFormResetListener(rootRef, () => {
    toggleState.setIsSelected(options.defaultChecked ?? false);
  });

  inClient(() => {
    // Keep native input's JavaScript .indeterminate property synchronized in the browser
    const syncIndeterminate = () => {
      const input = inputRef();
      if (input) {
        input.indeterminate = Boolean(unwrapValue(indeterminate));
      }
    };

    if (isValue(indeterminate)) {
      indeterminate.watch(() => syncIndeterminate());
    }
    if (isValue(toggleState.isSelected)) {
      toggleState.isSelected.watch(() => syncIndeterminate());
    }
    onMounted(() => syncIndeterminate());
  });

  const checkboxDataset: CheckboxDataSet = {
    dataChecked: toDataAttr(toggleState.isSelected),
    dataIndeterminate: toDataAttr(indeterminate),
  };

  const dataset: CheckboxCombinedDataSet = {
    ...formControl.dataset,
    ...checkboxDataset,
  };

  const fieldProps: SeidrElementProps<"input"> = {
    ...formControl.fieldProps,
    type: "checkbox",
    value,
    checked: toggleState.isSelected,
    ...checkboxDataset,
  };

  return {
    id: formControl.id,
    value,
    checked: toggleState.isSelected,
    indeterminate,
    isChecked: () => unwrapValue(toggleState.isSelected),
    isIndeterminate: () => Boolean(unwrapValue(indeterminate)),
    isFocused,
    toggle: () => toggleState.toggle(),
    setChecked: (newChecked: boolean) => toggleState.setIsSelected(newChecked),
    inputRef,
    rootRef,
    controlRef,
    formControl,
    dataset,
    fieldProps,
  };
}
