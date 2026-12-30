import {
  createRef,
  inClient,
  isValue,
  type ReactiveValue,
  type SeidrElementProps,
  unwrapValue,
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

  const isBlocked = () => unwrapValue(formControl.isDisabled) || unwrapValue(formControl.isReadOnly);

  const controlled = createControlledValue<string>({
    value: options.value,
    defaultValue: options.defaultValue ?? "",
    onChange: options.onChange,
    isBlocked,
  });

  const exposedValue: ReactiveValue<string> = controlled.value;

  const inputRef = createRef<HTMLInputElement>();
  const textAreaRef = createRef<HTMLTextAreaElement>();
  const rootRef = createRef<HTMLElement>();

  const syncDomControlValue = (val: string) => {
    const inputEl = inputRef();
    if (inputEl && inputEl.value !== val) {
      inputEl.value = val;
    }
    const textAreaEl = textAreaRef();
    if (textAreaEl && textAreaEl.value !== val) {
      textAreaEl.value = val;
    }
  };

  inClient(() => {
    if (isValue(exposedValue)) {
      exposedValue.watch((next) => {
        syncDomControlValue(next);
      });
    }

    inputRef.bind((el) => {
      if (el) {
        const current = controlled.get();
        if (el.value !== current) {
          el.value = current;
        }
      }
    });

    textAreaRef.bind((el) => {
      if (el) {
        const current = controlled.get();
        if (el.value !== current) {
          el.value = current;
        }
      }
    });
  });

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
    syncDomControlValue(controlled.get());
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
