import {
  createRef,
  createValue,
  isObservable,
  type ObservableValue,
  type ReactiveValue,
  type SeidrElementProps,
  useId,
} from "@fimbul-works/seidr";
import { useFormControl } from "../form-control/use-form-control.js";
import { useFormResetListener } from "../hooks/use-form-reset-listener.js";
import { createControlledValue } from "../utils/controlled.js";
import type { UseTextFieldOptions, UseTextFieldResult } from "./types.js";

/**
 * Headless coordinator hook providing reactive state, accessibility bindings,
 * and form control integration for an accessible TextField component.
 */
export function useTextField(options: UseTextFieldOptions = {}): UseTextFieldResult {
  const baseId: ReactiveValue<string> = options.id ?? useId("TextField");

  const formControl = useFormControl({
    id: baseId,
    name: options.name,
    validationState: options.validationState,
    required: options.required,
    disabled: options.disabled,
    readOnly: options.readOnly,
    fieldId: options.fieldId,
  });

  const isBlocked = () => formControl.isDisabled() || formControl.isReadOnly();

  const controlled = createControlledValue<string>({
    value: options.value,
    defaultValue: options.defaultValue ?? "",
    onChange: options.onChange,
    isBlocked,
  });

  const exposedValue: ObservableValue<string> = isObservable<string>(controlled.value)
    ? controlled.value
    : createValue(controlled.value, { hydrate: false, readOnly: true });

  const inputRef = createRef<HTMLInputElement>();
  const textAreaRef = createRef<HTMLTextAreaElement>();
  const rootRef = createRef<HTMLElement>();

  const onInput = (e: Event): void => {
    const target = e.target as HTMLInputElement | HTMLTextAreaElement | null;
    if (!target) return;

    if (isBlocked()) {
      target.value = controlled.get();
      return;
    }

    controlled.setValue(target.value);

    // Keep native input's value in sync with state in case controlled value was not mutated
    target.value = controlled.get();
  };

  // Form reset restores initial default value (bypasses disabled/readOnly interaction guards)
  useFormResetListener(rootRef, () => {
    controlled.reset();
  });

  const fieldProps: SeidrElementProps<"input"> = {
    ...formControl.fieldProps,
    value: exposedValue,
  };

  return {
    id: formControl.id,
    name: formControl.name,
    value: exposedValue,
    getValue: controlled.get,
    setValue: controlled.setValue,
    inputRef,
    textAreaRef,
    rootRef,
    onInput,
    formControl,
    dataset: formControl.dataset,
    fieldProps,
  };
}
