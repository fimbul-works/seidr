import {
  createRef,
  createValue,
  type DerivedValue,
  isObservable,
  isValue,
  mergeValues,
  type ObservableValue,
  type ReactiveValue,
  type SeidrElementProps,
  useEffect,
  useId,
} from "@fimbul-works/seidr";
import { useFormControl } from "../form-control/use-form-control.js";
import { useFormResetListener } from "../hooks/use-form-reset-listener.js";
import { createControlledValue } from "../utils/controlled.js";
import { toDataAttr } from "../utils/reactive.js";
import type { PasswordFieldDataSet, UsePasswordFieldOptions, UsePasswordFieldResult } from "./types.js";

/**
 * Headless coordinator hook providing reactive state, visibility toggling,
 * accessibility bindings, and form control integration for PasswordField.
 */
export function usePasswordField(options: UsePasswordFieldOptions = {}): UsePasswordFieldResult {
  const baseId: ReactiveValue<string> = options.id ?? useId("PasswordField");

  const formControl = useFormControl({
    id: baseId,
    name: options.name,
    validationState: options.validationState,
    required: options.required,
    disabled: options.disabled,
    readOnly: options.readOnly,
    fieldId: options.fieldId,
  });

  const translations = {
    showPassword: options.translations?.showPassword ?? "Show password",
    hidePassword: options.translations?.hidePassword ?? "Hide password",
  };

  const isValueBlocked = () => formControl.isDisabled() || formControl.isReadOnly();
  const isVisibilityBlocked = () => formControl.isDisabled() || formControl.isReadOnly();

  const valueControlled = createControlledValue<string>({
    value: options.value,
    defaultValue: options.defaultValue ?? "",
    onChange: options.onChange,
    isBlocked: isValueBlocked,
  });

  // Never expose raw writable state directly so disabled/readOnly guards cannot be bypassed.
  const exposedValue: ObservableValue<string> = isValue<string>(valueControlled.value)
    ? valueControlled.value.as((v) => v)
    : createValue(valueControlled.value, { hydrate: false, readOnly: true });

  const effectiveDefaultVisible = options.defaultVisible ?? false;

  const visibleControlled = createControlledValue<boolean>({
    value: options.visible,
    defaultValue: formControl.isReadOnly() ? false : effectiveDefaultVisible,
    onChange: options.onVisibilityChange,
    isBlocked: isVisibilityBlocked,
  });

  // Toggling readOnly to true immediately reverts visibility back to masked password mode.
  formControl.isReadOnly.bind((ro) => {
    if (ro) {
      visibleControlled.reset(false);
    }
  });

  const rawVisible: ObservableValue<boolean> = isObservable<boolean>(visibleControlled.value)
    ? visibleControlled.value
    : createValue(visibleControlled.value, { hydrate: false, readOnly: true });

  const isVisible: DerivedValue<boolean> = mergeValues(() => (formControl.isReadOnly() ? false : rawVisible()), {
    parents: [formControl.isReadOnly, rawVisible],
  });

  const inputType: DerivedValue<"text" | "password"> = isVisible.as((visible) => (visible ? "text" : "password"));

  const inputRef = createRef<HTMLInputElement>();
  const rootRef = createRef<HTMLElement>();
  const controlRef = createRef<HTMLElement>();
  const triggerRef = createRef<HTMLElement>();

  const onInput = (e: Event): void => {
    const target = e.target as HTMLInputElement | null;
    if (!target) return;

    if (isValueBlocked()) {
      target.value = valueControlled.get();
      return;
    }

    const nextValue = target.value;
    valueControlled.setValue(nextValue);
    options.onInput?.(nextValue, e);

    // Keep native input's value in sync with state in case controlled value was not mutated.
    target.value = valueControlled.get();
  };

  // Form reset restores initial default value and default visibility (masked when readOnly).
  useFormResetListener(rootRef, () => {
    valueControlled.reset();
    visibleControlled.reset(formControl.isReadOnly() ? false : effectiveDefaultVisible);
  });

  // Form submit automatically reverts visibility back to masked type="password".
  useEffect(() => {
    const el = rootRef();
    if (!el) return;

    const form = el.tagName === "FORM" ? (el as HTMLFormElement) : el.closest("form");
    if (!form) return;

    const handleSubmit = () => {
      visibleControlled.reset(false);
    };

    form.addEventListener("submit", handleSubmit, { capture: true });
    return () => form.removeEventListener("submit", handleSubmit, { capture: true });
  }, [rootRef]);

  const dataset: PasswordFieldDataSet = {
    ...formControl.dataset,
    dataVisible: toDataAttr(isVisible),
  };

  const fieldProps: SeidrElementProps<"input"> = {
    ...formControl.fieldProps,
    type: inputType,
    value: exposedValue,
    dataVisible: dataset.dataVisible,
  };

  return {
    id: formControl.id,
    name: formControl.name,
    value: exposedValue,
    getValue: valueControlled.get,
    setValue: valueControlled.setValue,
    isVisible,
    getVisible: () => isVisible(),
    setVisible: (visible: boolean) => visibleControlled.setValue(visible),
    toggleVisibility: () => visibleControlled.setValue((prev) => !prev),
    inputType,
    translations,
    inputRef,
    rootRef,
    controlRef,
    triggerRef,
    onInput,
    formControl,
    dataset,
    fieldProps,
  };
}
