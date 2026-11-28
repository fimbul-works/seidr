import { isFn } from "@fimbul-works/hvat";
import {
  createRef,
  createValue,
  type DerivedValue,
  inClient,
  isObservable,
  type ObservableValue,
  onUnmounted,
  unwrapValue,
  useId,
  type Value,
} from "@fimbul-works/seidr";
import { useFormControl } from "../form-control/use-form-control.js";
import { type Direction, useDirection } from "../hooks/use-direction.js";
import { useFormResetListener } from "../hooks/use-form-reset-listener.js";
import { createControlledValue } from "../utils/controlled.js";
import { combineReactive, deriveId, mapReactive } from "../utils/reactive.js";
import type { SliderDataSet, UseSliderOptions, UseSliderResult } from "./types.js";
import { clamp, getClosestValueIndex, snapValueToStep } from "./utils.js";

/**
 * Headless state coordinator for an accessible WAI-ARIA Slider collection.
 */
export function useSlider(options: UseSliderOptions = {}): UseSliderResult {
  const {
    id: customId,
    minValue = 0,
    maxValue = 100,
    step = 1,
    minStepsBetweenThumbs = 0,
    orientation = "horizontal",
    inverted = false,
  } = options;

  const baseId = customId ?? useId("Slider");

  const formControl = useFormControl({
    id: baseId,
    name: options.name,
    validationState: options.validationState,
    required: options.required,
    disabled: options.disabled,
    readOnly: options.readOnly,
    fieldId: deriveId(baseId, "input-0"),
  });

  const direction = useDirection();
  const rootRef = createRef<HTMLElement>();

  const getMin = (): number => unwrapValue(minValue);
  const getMax = (): number => unwrapValue(maxValue);
  const getStep = (): number => unwrapValue(step);
  const getMinStepsBetweenThumbs = (): number => unwrapValue(minStepsBetweenThumbs);
  const getOrientation = () => unwrapValue(orientation);
  const isInverted = (): boolean => Boolean(unwrapValue(inverted));

  const getEffectiveDirection = (): Direction => {
    const el = rootRef();
    if (el && isFn(el.closest)) {
      const closestDir = el.closest("[dir]")?.getAttribute("dir");
      if (closestDir === "rtl" || closestDir === "ltr") {
        return closestDir;
      }
    }
    return direction();
  };

  const isSlidingFromLeft = (): boolean => {
    const isLTR = getEffectiveDirection() === "ltr";
    const inv = isInverted();
    return (isLTR && !inv) || (!isLTR && inv);
  };

  const normalizeValues = (v: number[] | number | undefined): number[] => {
    if (v === undefined) return [getMin()];
    return Array.isArray(v) ? v : [v];
  };

  const initialDefault = normalizeValues(options.defaultValue);
  const isSingleNumberMode = options.value !== undefined && !Array.isArray(unwrapValue(options.value));
  const isBlocked = (): boolean => formControl.isDisabled() || formControl.isReadOnly();

  const controlled = createControlledValue<number[] | number>({
    value: options.value,
    defaultValue: initialDefault,
    onChange: options.onChange ? (next) => options.onChange?.(normalizeValues(next)) : undefined,
    isBlocked,
  });

  let values: ObservableValue<number[]>;
  if (options.value === undefined) {
    values = controlled.value as ObservableValue<number[]>;
  } else if (isObservable<number[] | number>(controlled.value)) {
    values = isSingleNumberMode
      ? (mapReactive(controlled.value, normalizeValues) as DerivedValue<number[]>)
      : (controlled.value as ObservableValue<number[]>);
  } else {
    values = createValue<number[]>(normalizeValues(controlled.value), { hydrate: false, readOnly: true });
  }

  const getValues = (): number[] => normalizeValues(controlled.get());

  const resetValues = () => {
    const prev = getValues();
    if (prev.length === initialDefault.length && prev.every((v, i) => v === initialDefault[i])) {
      return;
    }
    const next: number[] | number = isSingleNumberMode ? (initialDefault[0] ?? getMin()) : [...initialDefault];
    controlled.reset(next);
  };

  useFormResetListener(rootRef, resetValues);

  const focusedThumb: Value<number | undefined> = createValue<number | undefined>(undefined, { hydrate: false });
  const draggingThumb: Value<number | undefined> = createValue<number | undefined>(undefined, { hydrate: false });
  const isDragging: DerivedValue<boolean> = draggingThumb.as((idx) => idx !== undefined);
  const isThumbDragging = (index: number): DerivedValue<boolean> => draggingThumb.as((idx) => idx === index);

  const trackElement: Value<HTMLElement | null> = createValue<HTMLElement | null>(null, { hydrate: false });

  const pageSize = combineReactive([minValue, maxValue, step], () => {
    const min = getMin();
    const max = getMax();
    const s = getStep();
    if (s <= 0) return (max - min) / 10;
    return Math.max(snapValueToStep((max - min) / 10, 0, max - min, s), s);
  });

  const getPageSize = (): number => unwrapValue(pageSize);

  const getValuePercent = (val: number): number => {
    const min = getMin();
    const max = getMax();
    if (max === min) return 0;
    return clamp((val - min) / (max - min), 0, 1);
  };

  const getThumbPercent = (index: number): DerivedValue<number> =>
    combineReactive([values, minValue, maxValue, orientation, inverted, direction, rootRef], () => {
      const vals = getValues();
      const val = vals[index] ?? getMin();
      const pct = getValuePercent(val);
      if (getOrientation() === "vertical") {
        return isInverted() ? 1 - pct : pct;
      }
      return isSlidingFromLeft() ? pct : 1 - pct;
    }) as DerivedValue<number>;

  const getThumbValue = (index: number): number => {
    return getValues()[index] ?? getMin();
  };

  const getThumbMinValue = (index: number): number => {
    const min = getMin();
    if (index <= 0) return min;
    const vals = getValues();
    const prev = vals[index - 1];
    return prev !== undefined ? prev + getMinStepsBetweenThumbs() * getStep() : min;
  };

  const getThumbMaxValue = (index: number): number => {
    const max = getMax();
    const vals = getValues();
    if (index < 0 || index >= vals.length - 1) return max;
    const next = vals[index + 1];
    return next !== undefined ? next - getMinStepsBetweenThumbs() * getStep() : max;
  };

  const setThumbValue = (index: number, rawVal: number): boolean => {
    if (isBlocked()) return false;

    const current = [...getValues()];
    if (index < 0 || index >= current.length) return false;

    const min = getMin();
    const max = getMax();
    const stepVal = getStep();
    const snapped = stepVal > 0 ? snapValueToStep(rawVal, min, max, stepVal) : clamp(rawVal, min, max);

    const minAllowed = getThumbMinValue(index);
    const maxAllowed = getThumbMaxValue(index);

    const clamped = clamp(snapped, minAllowed, maxAllowed);
    if (current[index] === clamped) return false;

    current[index] = clamped;
    const next: number[] | number = isSingleNumberMode ? clamped : current;
    controlled.setValue(next);
    return true;
  };

  const getValueFromPointer = (pointerCoord: { x: number; y: number }): number => {
    const track = trackElement();
    const min = getMin();
    const max = getMax();
    if (!track) return min;

    const rect = track.getBoundingClientRect();
    const isVertical = getOrientation() === "vertical";
    const size = isVertical ? rect.height : rect.width;
    if (size <= 0) return min;

    let percent: number;
    if (isVertical) {
      percent = (rect.bottom - pointerCoord.y) / size;
      if (isInverted()) {
        percent = 1 - percent;
      }
    } else {
      percent = (pointerCoord.x - rect.left) / size;
      if (!isSlidingFromLeft()) {
        percent = 1 - percent;
      }
    }

    percent = clamp(percent, 0, 1);
    const rawVal = min + percent * (max - min);
    const stepVal = getStep();
    return stepVal > 0 ? snapValueToStep(rawVal, min, max, stepVal) : clamp(rawVal, min, max);
  };

  let cleanupDragListeners: (() => void) | undefined;

  const stopActiveDrag = () => {
    cleanupDragListeners?.();
    cleanupDragListeners = undefined;
  };

  onUnmounted(stopActiveDrag);

  const startDrag = (e: PointerEvent, initialThumbIndex?: number) => {
    if (isBlocked()) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;

    inClient(() => {
      stopActiveDrag();

      const target = e.currentTarget as HTMLElement | null;
      if (target && isFn(target.setPointerCapture)) {
        try {
          target.setPointerCapture(e.pointerId);
        } catch {
          // Synthetic events or unsupported environments may reject pointer capture
        }
      }

      const calculatedVal = getValueFromPointer({ x: e.clientX, y: e.clientY });
      const current = getValues();

      const activeIndex =
        initialThumbIndex !== undefined ? initialThumbIndex : getClosestValueIndex(current, calculatedVal);

      focusedThumb(activeIndex);
      draggingThumb(activeIndex);

      if (initialThumbIndex === undefined) {
        setThumbValue(activeIndex, calculatedVal);
      }

      const onPointerMove = (moveEvent: PointerEvent) => {
        if (moveEvent.pointerId !== e.pointerId) return;
        const nextVal = getValueFromPointer({ x: moveEvent.clientX, y: moveEvent.clientY });
        setThumbValue(activeIndex, nextVal);
      };

      const detach = () => {
        if (target && isFn(target.releasePointerCapture)) {
          try {
            target.releasePointerCapture(e.pointerId);
          } catch {
            // Element might already be uncaptured
          }
        }

        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerup", onPointerUp);
        window.removeEventListener("pointercancel", onPointerUp);

        draggingThumb(undefined);
      };

      const onPointerUp = (upEvent: PointerEvent) => {
        if (upEvent.pointerId !== e.pointerId) return;
        stopActiveDrag();
        options.onChangeEnd?.(getValues());
      };

      cleanupDragListeners = detach;

      window.addEventListener("pointermove", onPointerMove);
      window.addEventListener("pointerup", onPointerUp);
      window.addEventListener("pointercancel", onPointerUp);
    });
  };

  const handleTrackPointerDown = (e: PointerEvent) => {
    if (isBlocked()) return;
    e.preventDefault();
    startDrag(e);
  };

  const handleThumbPointerDown = (index: number, e: PointerEvent) => {
    if (isBlocked()) return;
    e.preventDefault();
    e.stopPropagation();
    const target = e.currentTarget as HTMLElement | null;
    if (target && isFn(target.focus)) {
      target.focus();
    }
    startDrag(e, index);
  };

  const handleThumbKeyDown = (index: number, e: KeyboardEvent) => {
    if (isBlocked()) return;

    const current = getThumbValue(index);
    const delta = e.shiftKey ? getPageSize() : getStep();
    const isVertical = getOrientation() === "vertical";
    const inv = isInverted();
    const horizontalStepSign = isVertical ? (inv ? -1 : 1) : isSlidingFromLeft() ? 1 : -1;
    const verticalStepSign = inv ? -1 : 1;

    let nextVal = current;

    switch (e.key) {
      case "ArrowRight":
      case "Right":
        e.preventDefault();
        nextVal = current + delta * horizontalStepSign;
        break;
      case "ArrowLeft":
      case "Left":
        e.preventDefault();
        nextVal = current - delta * horizontalStepSign;
        break;
      case "ArrowUp":
      case "Up":
        e.preventDefault();
        nextVal = current + delta * verticalStepSign;
        break;
      case "ArrowDown":
      case "Down":
        e.preventDefault();
        nextVal = current - delta * verticalStepSign;
        break;
      case "PageUp":
        e.preventDefault();
        nextVal = current + getPageSize() * verticalStepSign;
        break;
      case "PageDown":
        e.preventDefault();
        nextVal = current - getPageSize() * verticalStepSign;
        break;
      case "Home":
        e.preventDefault();
        nextVal = inv ? getThumbMaxValue(index) : getThumbMinValue(index);
        break;
      case "End":
        e.preventDefault();
        nextVal = inv ? getThumbMinValue(index) : getThumbMaxValue(index);
        break;
      default:
        return;
    }

    if (setThumbValue(index, nextVal)) {
      options.onChangeEnd?.(getValues());
    }
  };

  const getValueLabel = combineReactive([values, minValue, maxValue], () => {
    const vals = getValues();
    if (options.getValueLabel) {
      return options.getValueLabel({ values: vals, min: getMin(), max: getMax() });
    }
    return vals.join(", ");
  }) as DerivedValue<string>;

  const getThumbValueLabel = (index: number): DerivedValue<string> =>
    combineReactive([values, minValue, maxValue], () => {
      const vals = getValues();
      if (options.getValueLabel) {
        return options.getValueLabel({ values: vals, min: getMin(), max: getMax() });
      }
      return String(vals[index] ?? getMin());
    }) as DerivedValue<string>;

  const registerTrack = (el: HTMLElement | null) => {
    trackElement(el);
  };

  const generateThumbId = (index: number) => deriveId(baseId, `thumb-${index}`);
  const generateInputId = (index: number) => deriveId(baseId, `input-${index}`);

  const dataset: SliderDataSet = {
    ...formControl.dataset,
    dataOrientation: orientation,
  };

  return {
    id: baseId,
    formControl,
    values,
    getThumbValue,
    setThumbValue,
    getThumbMinValue,
    getThumbMaxValue,
    getThumbPercent,
    getValuePercent,
    getValueLabel,
    getThumbValueLabel,
    focusedThumb,
    draggingThumb,
    isDragging,
    isThumbDragging,
    minValue,
    maxValue,
    step,
    minStepsBetweenThumbs,
    pageSize,
    orientation,
    inverted,
    direction,
    isSlidingFromLeft,
    isDisabled: formControl.isDisabled,
    isReadOnly: formControl.isReadOnly,
    isRequired: formControl.isRequired,
    isInvalid: formControl.isInvalid,
    rootRef,
    resetValues,
    registerTrack,
    trackElement,
    handleTrackPointerDown,
    handleThumbPointerDown,
    handleThumbKeyDown,
    generateThumbId,
    generateInputId,
    name: formControl.name,
    dataset,
  };
}
