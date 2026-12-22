import { isUndef } from "@fimbul-works/hvat";
import { createRef, inClient, isValue, type ReactiveValue, unwrapValue, useId } from "@fimbul-works/seidr";
import { useFormControl } from "../form-control/use-form-control.js";
import { useFormResetListener } from "../hooks/use-form-reset-listener.js";
import { createControlledValue } from "../utils/controlled.js";
import { combineReactive, mapReactive } from "../utils/reactive.js";
import type { NumberFieldDataSet, UseNumberFieldOptions, UseNumberFieldResult } from "./types.js";
import { handleDecimalOperation, isValidPartialNumber, parseNumberString, snapValueToStep } from "./utils.js";

/**
 * Headless hook managing state, accessibility, decimal precision, formatting,
 * and keyboard interaction for an accessible NumberField component.
 */
export function useNumberField(options: UseNumberFieldOptions = {}): UseNumberFieldResult {
  const baseId: ReactiveValue<string> = options.id ?? useId("NumberField");

  const formControl = useFormControl({
    id: baseId,
    name: options.name,
    validationState: options.validationState,
    required: options.required,
    disabled: options.disabled,
    readOnly: options.readOnly,
    fieldId: options.fieldId,
  });

  const minValue = options.minValue ?? Number.NEGATIVE_INFINITY;
  const maxValue = options.maxValue ?? Number.POSITIVE_INFINITY;
  const step = options.step ?? 1;
  const largeStep = options.largeStep ?? step * 10;
  const changeOnWheel = options.changeOnWheel ?? true;
  const shouldFormat = options.format ?? true;
  const locale = options.locale ?? "en-US";

  const formatter = new Intl.NumberFormat(locale, options.formatOptions);

  const formatNumber = (n: number): string => {
    if (!shouldFormat) return Number.isNaN(n) ? "" : String(n);
    if (Number.isNaN(n)) return "";
    return formatter.format(n);
  };

  const parseRawValue = (str: string | number | undefined): number => {
    return parseNumberString(str);
  };

  const clamp = (n: number): number => {
    if (n < minValue) return minValue;
    if (n > maxValue) return maxValue;
    return n;
  };

  const formatInitial = (val: string | number | undefined): string => {
    if (val == null) return "";
    const parsed = parseRawValue(val);
    if (Number.isNaN(parsed)) return String(val);
    return formatNumber(parsed);
  };

  const hasControlledValue = !isUndef(options.value);
  const hasControlledRawValue = !isUndef(options.rawValue);

  const initialRaw = hasControlledRawValue
    ? (unwrapValue(options.rawValue) ?? Number.NaN)
    : !isUndef(options.defaultValue)
      ? parseRawValue(options.defaultValue)
      : hasControlledValue
        ? parseRawValue(unwrapValue(options.value))
        : Number.NaN;

  const initialFormatted = hasControlledValue
    ? (() => {
        const v = unwrapValue(options.value);
        return v != null ? String(v) : "";
      })()
    : !isUndef(options.defaultValue)
      ? formatInitial(options.defaultValue)
      : !Number.isNaN(initialRaw)
        ? formatNumber(initialRaw)
        : "";

  const isDisabled = () => unwrapValue(formControl.isDisabled);
  const isInputBlocked = () => isDisabled() || unwrapValue(formControl.isReadOnly);

  // Formatted value coordinator
  let exposedValue: ReactiveValue<string>;
  let getFormatted: () => string;
  let setFormatted: (next: string) => void;
  let resetFormatted: (next: string) => void;

  if (!hasControlledValue) {
    const vc = createControlledValue<string>({
      defaultValue: initialFormatted,
      onChange: options.onChange,
      isBlocked: isDisabled,
    });
    exposedValue = vc.value;
    getFormatted = vc.get;
    setFormatted = vc.setValue;
    resetFormatted = vc.reset;
  } else {
    const vc = createControlledValue<string | number>({
      value: options.value,
      defaultValue: initialFormatted,
      onChange: (next) => {
        options.onChange?.(String(next));
      },
      isBlocked: isDisabled,
    });
    getFormatted = () => {
      const v = vc.get();
      return v != null ? String(v) : "";
    };
    exposedValue = mapReactive(vc.value, (v) => (v != null ? String(v) : ""));
    setFormatted = (next: string) => vc.setValue(next);
    resetFormatted = (next: string) => vc.reset(next);
  }

  // Raw numeric value coordinator
  let exposedRawValue: ReactiveValue<number>;
  let getRaw: () => number;
  let setRaw: (next: number) => void;
  let resetRaw: (next: number) => void;

  if (hasControlledValue && !hasControlledRawValue) {
    const derivedRaw = mapReactive(exposedValue, (v) => parseRawValue(v));
    exposedRawValue = derivedRaw;
    getRaw = () => unwrapValue(derivedRaw);
    setRaw = () => {};
    resetRaw = () => {};
  } else if (!hasControlledRawValue) {
    const rc = createControlledValue<number>({
      defaultValue: initialRaw,
      onChange: options.onRawValueChange,
      isBlocked: isDisabled,
    });
    exposedRawValue = rc.value;
    getRaw = rc.get;
    setRaw = rc.setValue;
    resetRaw = rc.reset;
  } else {
    const rc = createControlledValue<number | undefined>({
      value: options.rawValue,
      defaultValue: initialRaw,
      onChange: (next) => {
        if (!isUndef(next)) {
          options.onRawValueChange?.(next);
        }
      },
      isBlocked: isDisabled,
    });
    getRaw = () => rc.get() ?? Number.NaN;
    exposedRawValue = mapReactive(rc.value, (v) => v ?? Number.NaN);
    setRaw = (next: number) => rc.setValue(next);
    resetRaw = (next: number) => rc.reset(next);
  }

  const inputRef = createRef<HTMLInputElement>();
  const hiddenInputRef = createRef<HTMLInputElement>();
  const rootRef = createRef<HTMLElement>();

  const syncDomInputs = (formatted: string, raw: number) => {
    const input = inputRef();
    if (input && input.value !== formatted) {
      input.value = formatted;
    }
    const hidden = hiddenInputRef();
    if (hidden) {
      hidden.value = Number.isNaN(raw) ? "" : String(raw);
    }
  };

  if (isValue(exposedValue)) {
    exposedValue.watch((newFormatted) => {
      syncDomInputs(newFormatted, getRaw());
    });
  }

  inClient(() => {
    inputRef.bind((el) => {
      if (el) {
        const current = getFormatted();
        if (el.value !== current) {
          el.value = current;
        }
      }
    });
    hiddenInputRef.bind((el) => {
      if (el) {
        const currentRaw = getRaw();
        const expected = Number.isNaN(currentRaw) ? "" : String(currentRaw);
        if (el.value !== expected) {
          el.value = expected;
        }
      }
    });
  });

  let isInternalRawUpdate = false;

  // Keep formatted display synchronized when controlled options.rawValue changes externally
  if (isValue<number | undefined>(options.rawValue) && !hasControlledValue) {
    options.rawValue.watch((newRaw) => {
      if (isInternalRawUpdate) return;
      const formatted = newRaw != null && !Number.isNaN(newRaw) ? formatNumber(newRaw) : "";
      if (getFormatted() !== formatted) {
        resetFormatted(formatted);
      }
      syncDomInputs(getFormatted(), newRaw ?? Number.NaN);
    });
  }

  const commitNumeric = (next: number, isReset = false) => {
    const clamped = Number.isNaN(next) ? Number.NaN : clamp(next);
    const formatted = Number.isNaN(clamped) ? "" : formatNumber(clamped);

    if (hasControlledRawValue) {
      isInternalRawUpdate = true;
      try {
        if (isReset) {
          resetRaw(clamped);
        } else {
          setRaw(clamped);
        }
      } finally {
        isInternalRawUpdate = false;
      }
      const actualRaw = getRaw();
      const actualFormatted = Number.isNaN(actualRaw) ? "" : formatNumber(actualRaw);
      if (isReset) {
        resetFormatted(actualFormatted);
      } else {
        setFormatted(actualFormatted);
      }
      syncDomInputs(getFormatted(), actualRaw);
    } else if (hasControlledValue) {
      const prevRaw = getRaw();
      if (isReset) {
        resetFormatted(formatted);
      } else {
        setFormatted(formatted);
      }
      if (!Object.is(prevRaw, clamped)) {
        options.onRawValueChange?.(clamped);
      }
      syncDomInputs(getFormatted(), getRaw());
    } else {
      if (isReset) {
        resetRaw(clamped);
        resetFormatted(formatted);
      } else {
        setRaw(clamped);
        setFormatted(formatted);
      }
      syncDomInputs(getFormatted(), getRaw());
    }
  };

  const setValue = (val: string | number) => {
    if (isDisabled()) return;

    const parsed = parseRawValue(val);
    if (!Number.isNaN(parsed)) {
      commitNumeric(parsed);
    } else {
      const strVal = String(val);
      if (hasControlledRawValue) {
        isInternalRawUpdate = true;
        try {
          setRaw(Number.NaN);
        } finally {
          isInternalRawUpdate = false;
        }
        setFormatted(strVal);
      } else if (hasControlledValue) {
        const prevRaw = getRaw();
        setFormatted(strVal);
        if (!Object.is(prevRaw, Number.NaN)) {
          options.onRawValueChange?.(Number.NaN);
        }
      } else {
        setRaw(Number.NaN);
        setFormatted(strVal);
      }
      syncDomInputs(getFormatted(), getRaw());
    }
  };

  const format = () => {
    let raw = getRaw();
    if (Number.isNaN(raw)) {
      raw = parseRawValue(getFormatted());
    }

    if (Number.isNaN(raw)) {
      syncDomInputs("", Number.NaN);
      return;
    }

    commitNumeric(raw);
  };

  const varyValue = (offset: number) => {
    if (isDisabled()) return;

    let current = getRaw();
    if (Number.isNaN(current)) {
      current = parseRawValue(getFormatted());
      if (Number.isNaN(current)) {
        current = 0;
      }
    }

    const op = offset > 0 ? "+" : "-";
    const absOffset = Math.abs(offset);

    let next = snapValueToStep(current, minValue, maxValue, absOffset);

    // If snapping alone didn't change the value in the intended direction, add offset and snap
    if ((op === "+" && next <= current) || (op === "-" && next >= current)) {
      const added = handleDecimalOperation(op, current, absOffset);
      next = snapValueToStep(added, minValue, maxValue, absOffset);
    }

    commitNumeric(next);
  };

  // Restore initial state on parent form reset (bypasses disabled/readOnly interaction guards)
  useFormResetListener(rootRef, () => {
    const defaultVal = options.defaultValue;
    if (!isUndef(defaultVal)) {
      const parsed = parseRawValue(defaultVal);
      if (!Number.isNaN(parsed)) {
        commitNumeric(parsed, true);
        return;
      }
    }
    commitNumeric(Number.NaN, true);
  });

  const handleInput = (e: Event) => {
    const target = e.target as HTMLInputElement;
    if (isInputBlocked()) {
      target.value = getFormatted();
      return;
    }

    const typed = target.value;

    if (options.allowedInput && typed && !options.allowedInput.test(typed)) {
      target.value = getFormatted();
      return;
    }

    if (!isValidPartialNumber(typed)) {
      target.value = getFormatted();
      return;
    }

    const parsed = parseRawValue(typed);

    if (hasControlledRawValue) {
      isInternalRawUpdate = true;
      try {
        if (!Number.isNaN(parsed)) {
          setRaw(parsed);
        } else if (typed.trim() === "") {
          setRaw(Number.NaN);
        }
      } finally {
        isInternalRawUpdate = false;
      }
      setFormatted(typed);
      target.value = getFormatted();
    } else if (hasControlledValue) {
      const prevRaw = getRaw();
      setFormatted(typed);
      target.value = getFormatted();
      if (!Number.isNaN(parsed) && !Object.is(prevRaw, parsed)) {
        options.onRawValueChange?.(parsed);
      } else if (typed.trim() === "" && !Object.is(prevRaw, Number.NaN)) {
        options.onRawValueChange?.(Number.NaN);
      }
    } else {
      setFormatted(typed);
      if (!Number.isNaN(parsed)) {
        setRaw(parsed);
      } else if (typed.trim() === "") {
        setRaw(Number.NaN);
      }
    }

    const hidden = hiddenInputRef();
    if (hidden) {
      const currentRaw = getRaw();
      hidden.value = Number.isNaN(currentRaw) ? "" : String(currentRaw);
    }
  };

  const handleBlur = () => {
    format();
  };

  const handleWheel = (e: WheelEvent) => {
    if (!changeOnWheel || isInputBlocked()) return;
    const input = inputRef();
    if (!input || input.ownerDocument.activeElement !== input) return;

    e.preventDefault();
    if (e.deltaY < 0) {
      varyValue(step);
    } else if (e.deltaY > 0) {
      varyValue(-step);
    }
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.defaultPrevented || isInputBlocked()) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    switch (e.key) {
      case "PageUp":
        e.preventDefault();
        varyValue(largeStep);
        break;
      case "ArrowUp":
      case "Up":
        e.preventDefault();
        varyValue(step);
        break;
      case "PageDown":
        e.preventDefault();
        varyValue(-largeStep);
        break;
      case "ArrowDown":
      case "Down":
        e.preventDefault();
        varyValue(-step);
        break;
      case "Home":
        if (Number.isFinite(minValue)) {
          e.preventDefault();
          setValue(minValue);
        }
        break;
      case "End":
        if (Number.isFinite(maxValue)) {
          e.preventDefault();
          setValue(maxValue);
        }
        break;
    }
  };

  const textValue: ReactiveValue<string> = !isUndef(options.textValue)
    ? combineReactive([options.textValue, exposedValue], () => {
        const custom = unwrapValue(options.textValue);
        return custom ?? unwrapValue(exposedValue).replace("-", "\u2212");
      })
    : mapReactive(exposedValue, (v) => v.replace("-", "\u2212"));

  const dataset: NumberFieldDataSet = {
    ...formControl.dataset,
  };

  return {
    formControl,
    value: exposedValue,
    rawValue: exposedRawValue,
    textValue,
    setValue,
    varyValue,
    format,
    minValue,
    maxValue,
    step,
    largeStep,
    changeOnWheel,
    formatNumber,
    parseRawValue,
    inputRef,
    hiddenInputRef,
    rootRef,
    dataset,
    handleInput,
    handleWheel,
    handleKeyDown,
    handleBlur,
  };
}
