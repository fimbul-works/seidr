import { isNullish, isUndef } from "@fimbul-works/hvat";
import {
  $,
  type ReactiveValue,
  resolvePropsAndChildren,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_SPIN_BUTTON } from "./constants.js";
import type { ValidationState } from "./form-control/types.js";
import { extractARIAProp, extractARIAProps } from "./utils/aria.js";
import { createControlledValue } from "./utils/controlled.js";
import { composeEventHandlers } from "./utils/events.js";
import { combineReactive, mapReactive, toARIABool, toDataAttr } from "./utils/reactive.js";

export interface SpinButtonOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  /**
   * The HTML element tag name to render.
   * @default "div"
   */
  as?: T;

  /**
   * The controlled value of the spin button.
   * `undefined` represents the empty state (announced as "Empty").
   */
  value?: ReactiveValue<number> | ReactiveValue<number | undefined>;

  /**
   * The default value when initially rendered (uncontrolled).
   * When omitted, the spin button starts empty (`aria-valuetext="Empty"`).
   */
  defaultValue?: number;

  /** Event handler called when the value changes. */
  onChange?: (value: number) => void;

  /** The formatted string representation of the value. */
  valueText?: ReactiveValue<string>;

  /** The smallest value allowed for the spin button. */
  minValue?: ReactiveValue<number>;

  /** The largest value allowed for the spin button. */
  maxValue?: ReactiveValue<number>;

  /** Increment/Decrement step (Arrow Up/Down). Defaults to 1. */
  step?: ReactiveValue<number>;

  /** Page Increment/Decrement step (Page Up/Down). Defaults to 10 * step. */
  largeStep?: ReactiveValue<number>;

  /** Whether the value rolls around between min and max when reaching bounds. Defaults to false. */
  loop?: ReactiveValue<boolean>;

  /**
   * The tab index of the spin button.
   * @default 0
   */
  tabIndex?: ReactiveValue<number>;

  /** Whether the spin button should display its "valid" or "invalid" visual styling. */
  validationState?: ReactiveValue<ValidationState | undefined>;

  /** Whether the user must fill the spin button before submitting. */
  required?: ReactiveValue<boolean>;

  /** Whether the spin button is disabled. */
  disabled?: ReactiveValue<boolean>;

  /** Whether the spin button is read only. */
  readOnly?: ReactiveValue<boolean>;

  /** Custom increment handler (called on ArrowUp). */
  onIncrement?: () => void;

  /** Custom decrement handler (called on ArrowDown). */
  onDecrement?: () => void;

  /** Custom page increment handler (called on PageUp). */
  onIncrementPage?: () => void;

  /** Custom page decrement handler (called on PageDown). */
  onDecrementPage?: () => void;

  /** Custom handler to jump to min (called on Home). */
  onDecrementToMin?: () => void;

  /** Custom handler to jump to max (called on End). */
  onIncrementToMax?: () => void;
}

export type SpinButtonProps<T extends keyof SeidrElementTagNameMap = "div"> = SpinButtonOptions<T> &
  Omit<
    SeidrElementProps<T>,
    "value" | "defaultValue" | "tabIndex" | "step" | "onChange" | "disabled" | "required" | "readOnly"
  >;

/**
 * SpinButton is an accessible numeric stepper atom implementing WAI-ARIA spinbutton
 * keyboard navigation (ArrowUp, ArrowDown, PageUp, PageDown, Home, End).
 */
export function SpinButton<T extends keyof SeidrElementTagNameMap = "div">(
  children?: SeidrChild,
): SeidrElementTagNameMap[T];
export function SpinButton<T extends keyof SeidrElementTagNameMap = "div">(
  props: SpinButtonProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T];
export function SpinButton<T extends keyof SeidrElementTagNameMap = "div">(
  propsOrChildren?: SpinButtonProps<T> | SeidrChild,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const [props, content] = resolvePropsAndChildren<SpinButtonProps<T>>(propsOrChildren, children);

  const {
    as = "div" as T,
    value: controlledValue,
    defaultValue,
    onChange,
    valueText,
    minValue,
    maxValue,
    step = 1,
    largeStep,
    loop = false,
    validationState,
    required = false,
    disabled = false,
    readOnly = false,
    onIncrement,
    onDecrement,
    onIncrementPage,
    onDecrementPage,
    onDecrementToMin,
    onIncrementToMax,
    tabIndex = 0,
    onkeydown,
    ...rawRest
  } = props;

  const [aria, restAfterARIA] = extractARIAProps(rawRest);
  const [, rest] = extractARIAProp(restAfterARIA, [
    "aria-valuenow",
    "aria-valuetext",
    "aria-valuemin",
    "aria-valuemax",
    "aria-required",
    "aria-disabled",
    "aria-readonly",
    "aria-invalid",
    "ariaValuenow",
    "ariaValuetext",
    "ariaValuemin",
    "ariaValuemax",
    "ariaReadonly",
  ]);

  const isBlocked = () => Boolean(unwrapValue(disabled) || unwrapValue(readOnly));

  const state = createControlledValue<number | undefined>({
    value: controlledValue as ReactiveValue<number | undefined>,
    defaultValue,
    ...(onChange
      ? {
          onChange: (next: number | undefined) => {
            if (!isUndef(next)) onChange(next);
          },
        }
      : {}),
    isBlocked,
  });

  const isInvalid = mapReactive(validationState, (s) => s === "invalid");
  const getStep = () => unwrapValue(step) ?? 1;
  const getLargeStep = () => unwrapValue(largeStep) ?? getStep() * 10;
  const isEmpty = (v: number | undefined): v is undefined => isNullish(v) || Number.isNaN(v);

  const handleStep = (delta: number) => {
    if (isBlocked()) return;
    const current = state.get();
    const min = unwrapValue(minValue);
    const max = unwrapValue(maxValue);

    // From the empty state: increment jumps to the bottom of the range, decrement to the top.
    if (isEmpty(current)) {
      state.setValue(delta > 0 ? (min ?? 0) : (max ?? min ?? 0));
      return;
    }

    const loopEnabled = Boolean(unwrapValue(loop));
    let next = current + delta;

    if (!isNullish(max) && next > max) {
      next = loopEnabled && !isNullish(min) ? min : max;
    } else if (!isNullish(min) && next < min) {
      next = loopEnabled && !isNullish(max) ? max : min;
    }

    state.setValue(next);
  };

  const handleJumpToMin = () => {
    if (isBlocked()) return;
    const min = unwrapValue(minValue);
    if (!isUndef(min)) {
      state.setValue(min);
    } else if (isEmpty(state.get())) {
      state.setValue(0);
    }
  };

  const handleJumpToMax = () => {
    if (isBlocked()) return;
    const max = unwrapValue(maxValue);
    if (!isUndef(max)) {
      state.setValue(max);
    } else if (isEmpty(state.get())) {
      state.setValue(unwrapValue(minValue) ?? 0);
    }
  };

  const handleKeyDown = composeEventHandlers(
    onkeydown,
    (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || isBlocked()) {
        return;
      }

      switch (e.key) {
        case "PageUp":
          e.preventDefault();
          if (onIncrementPage) {
            onIncrementPage();
          } else if (onIncrement) {
            onIncrement();
          } else {
            handleStep(getLargeStep());
          }
          break;
        case "ArrowUp":
        case "Up":
          e.preventDefault();
          if (onIncrement) {
            onIncrement();
          } else {
            handleStep(getStep());
          }
          break;
        case "PageDown":
          e.preventDefault();
          if (onDecrementPage) {
            onDecrementPage();
          } else if (onDecrement) {
            onDecrement();
          } else {
            handleStep(-getLargeStep());
          }
          break;
        case "ArrowDown":
        case "Down":
          e.preventDefault();
          if (onDecrement) {
            onDecrement();
          } else {
            handleStep(-getStep());
          }
          break;
        case "Home":
          e.preventDefault();
          if (onDecrementToMin) {
            onDecrementToMin();
          } else {
            handleJumpToMin();
          }
          break;
        case "End":
          e.preventDefault();
          if (onIncrementToMax) {
            onIncrementToMax();
          } else {
            handleJumpToMax();
          }
          break;
      }
    },
    { checkDefaultPrevented: true },
  );

  // Replace Unicode hyphen-minus (U+002D) with minus sign (U+2212)
  const effectiveTextValue = !isNullish(valueText)
    ? valueText
    : mapReactive(state.value, (v) => (!isNullish(v) ? String(v).replace("-", "\u2212") : "Empty"));

  const effectiveChildren = content ?? effectiveTextValue;
  // Disabled spin buttons are not focusable: omit tabindex entirely instead of forcing -1.
  const effectiveTabIndex = combineReactive([disabled, tabIndex], () =>
    unwrapValue(disabled) ? undefined : (unwrapValue(tabIndex) ?? 0),
  );

  const ariaValueNow = mapReactive(state.value, (v) => (!isNullish(v) && !Number.isNaN(v) ? v : undefined));
  const ariaValueMin = !isUndef(minValue)
    ? mapReactive(minValue, (v) => (!isNullish(v) && !Number.isNaN(v) ? v : undefined))
    : undefined;
  const ariaValueMax = !isUndef(maxValue)
    ? mapReactive(maxValue, (v) => (!isNullish(v) && !Number.isNaN(v) ? v : undefined))
    : undefined;

  return $(
    as,
    {
      dataComponent: DATA_COMPONENT_SPIN_BUTTON,
      ...rest,
      ...(!isUndef(aria.ariaLabel) ? { ariaLabel: aria.ariaLabel } : {}),
      ...(!isUndef(aria.ariaLabelledBy) ? { ariaLabelledBy: aria.ariaLabelledBy } : {}),
      ...(!isUndef(aria.ariaDescribedBy) ? { ariaDescribedBy: aria.ariaDescribedBy } : {}),
      ...(!isUndef(aria.ariaErrorMessage) ? { ariaErrorMessage: aria.ariaErrorMessage } : {}),
      role: "spinbutton",
      tabIndex: effectiveTabIndex,
      ariaValueNow,
      ariaValueText: effectiveTextValue,
      ...(!isUndef(ariaValueMin) ? { ariaValueMin } : {}),
      ...(!isUndef(ariaValueMax) ? { ariaValueMax } : {}),
      ariaRequired: toARIABool(required),
      ariaDisabled: toARIABool(disabled),
      ariaReadOnly: toARIABool(readOnly),
      ariaInvalid: toARIABool(isInvalid),
      dataRequired: toDataAttr(required),
      dataDisabled: toDataAttr(disabled),
      dataReadonly: toDataAttr(readOnly),
      dataInvalid: toDataAttr(isInvalid),
      onkeydown: handleKeyDown,
    } as SeidrElementProps<T>,
    effectiveChildren,
  );
}
