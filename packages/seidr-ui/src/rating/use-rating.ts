import { isNull, isNullish } from "@fimbul-works/hvat";
import {
  createRef,
  createValue,
  type DerivedValue,
  isValue,
  mergeValues,
  type ReactiveValue,
  unwrapValue,
  useId,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_RATING } from "../constants.js";
import { useFormControl } from "../form-control/use-form-control.js";
import { useDirection } from "../hooks/use-direction.js";
import { useFormResetListener } from "../hooks/use-form-reset-listener.js";
import { createControlledValue } from "../utils/controlled.js";
import { toReadOnlyReactive } from "../utils/reactive.js";
import type { RatingDataSet, RatingItemState, UseRatingOptions, UseRatingResult } from "./types.js";

/**
 * Headless coordinator hook managing rating score, hover preview, half-star calculations,
 * orientation/RTL-aware keyboard navigation, roving tabindex focus, and form submission synchronization.
 */
export function useRating(options: UseRatingOptions = {}): UseRatingResult {
  const id = options.id ?? useId("Rating");
  const dataComponent = options.dataComponent ?? DATA_COMPONENT_RATING;
  const max = options.max ?? 5;
  const allowHalf = options.allowHalf ?? false;
  const allowClear = options.allowClear ?? true;
  const orientation = options.orientation ?? "horizontal";
  const direction = useDirection();

  const formControl = useFormControl({
    id,
    name: options.name,
    disabled: options.disabled,
    readOnly: options.readOnly,
    required: options.required,
    validationState: options.validationState,
    fieldId: options.fieldId,
  });

  const isDisabled = formControl.isDisabled;
  const isReadOnly = formControl.isReadOnly;
  const isBlocked = (): boolean => unwrapValue(isDisabled) || unwrapValue(isReadOnly);

  const defaultValue = options.defaultValue ?? 0;
  const controlled = createControlledValue<number>({
    value: options.value,
    defaultValue,
    onChange: options.onChange,
    isBlocked,
  });

  const value: ReactiveValue<number> = toReadOnlyReactive(controlled.value);

  const hoveredValueState = createValue<number | null>(null, { hydrate: false });
  const hoveredValue = hoveredValueState.as((v) => v);

  const displayValue: DerivedValue<number> = isValue(controlled.value)
    ? mergeValues(() => hoveredValueState() ?? controlled.get(), {
        parents: [hoveredValueState, controlled.value],
      })
    : hoveredValueState.as((hovered) => hovered ?? controlled.get());

  const rootRef = createRef<HTMLElement>();
  const itemElements = new Map<number, HTMLElement>();

  const registerItem = (itemVal: number, el: HTMLElement | null) => {
    if (el) {
      itemElements.set(itemVal, el);
    } else {
      itemElements.delete(itemVal);
    }
  };

  const getMax = (): number => Math.max(0, Math.floor(unwrapValue(max)));
  const getOrientation = () => unwrapValue(orientation);

  const clamp = (val: number): number => Math.max(0, Math.min(getMax(), val));

  const setValue = (val: number) => {
    controlled.setValue(clamp(val));
  };

  const setHoveredValue = (val: number | null) => {
    if (isNullish(val)) {
      hoveredValueState(null);
      return;
    }
    if (isBlocked()) return;
    hoveredValueState(clamp(val));
  };

  const commitItemValue = (itemVal: number) => {
    if (isBlocked()) return;
    const hovered = hoveredValueState();
    const isHoverOnItem = !isNull(hovered) && Math.ceil(hovered) === itemVal;
    const current = isHoverOnItem ? hovered : itemVal;

    if (allowClear && controlled.get() === current) {
      setValue(0);
    } else {
      setValue(current);
    }
    hoveredValueState(null);
  };

  const handleItemPointerMove = (e: PointerEvent, itemVal: number, target: HTMLElement) => {
    if (isBlocked()) return;

    if (allowHalf && target) {
      const rect = target.getBoundingClientRect();
      const isHorizontal = getOrientation() === "horizontal";

      if (isHorizontal) {
        const isRTL = unwrapValue(direction) === "rtl";
        const isFirstHalf = isRTL ? rect.right - e.clientX < rect.width / 2 : e.clientX - rect.left < rect.width / 2;
        if (isFirstHalf) {
          setHoveredValue(Math.max(0.5, itemVal - 0.5));
          return;
        }
      } else {
        const isTopHalf = e.clientY - rect.top < rect.height / 2;
        if (isTopHalf) {
          setHoveredValue(Math.max(0.5, itemVal - 0.5));
          return;
        }
      }
    }

    setHoveredValue(itemVal);
  };

  const handleItemPointerEnter = (e: PointerEvent, itemVal: number, target: HTMLElement) => {
    handleItemPointerMove(e, itemVal, target);
  };

  const step = allowHalf ? 0.5 : 1;

  const increment = (customStep?: number) => {
    setValue(controlled.get() + (customStep ?? step));
  };

  const decrement = (customStep?: number) => {
    setValue(controlled.get() - (customStep ?? step));
  };

  const focusItemForValue = (val: number) => {
    const maxVal = getMax();
    if (maxVal <= 0) return;
    const targetItem = Math.max(1, Math.min(maxVal, Math.ceil(val)));
    itemElements.get(targetItem)?.focus();
  };

  const handleRootKeyDown = (e: KeyboardEvent) => {
    if (isBlocked()) return;

    const isHorizontal = getOrientation() === "horizontal";
    const isRTL = unwrapValue(direction) === "rtl";

    switch (e.key) {
      case "ArrowRight":
        e.preventDefault();
        e.stopPropagation();
        hoveredValueState(null);
        if (isHorizontal && isRTL) {
          decrement();
        } else {
          increment();
        }
        focusItemForValue(controlled.get());
        break;
      case "ArrowLeft":
        e.preventDefault();
        e.stopPropagation();
        hoveredValueState(null);
        if (isHorizontal && isRTL) {
          increment();
        } else {
          decrement();
        }
        focusItemForValue(controlled.get());
        break;
      case "ArrowUp":
        e.preventDefault();
        e.stopPropagation();
        hoveredValueState(null);
        increment();
        focusItemForValue(controlled.get());
        break;
      case "ArrowDown":
        e.preventDefault();
        e.stopPropagation();
        hoveredValueState(null);
        decrement();
        focusItemForValue(controlled.get());
        break;
      case "Home":
        e.preventDefault();
        e.stopPropagation();
        hoveredValueState(null);
        setValue(0);
        focusItemForValue(controlled.get());
        break;
      case "End":
        e.preventDefault();
        e.stopPropagation();
        hoveredValueState(null);
        setValue(getMax());
        focusItemForValue(controlled.get());
        break;
    }
  };

  const getItemState = (itemVal: number): DerivedValue<RatingItemState> => {
    return displayValue.as((dv) => {
      if (dv >= itemVal) return "checked";
      if (allowHalf && dv >= itemVal - 0.5) return "half";
      return "unchecked";
    });
  };

  // Listen to parent <form> reset events (bypasses disabled/readOnly guards via controlled.reset)
  useFormResetListener(rootRef, () => {
    controlled.reset();
    hoveredValueState(null);
  });

  const dataset: RatingDataSet = {
    ...formControl.dataset,
    dataOrientation: orientation,
  };

  return {
    id,
    dataComponent,
    ariaLabel: options.ariaLabel,
    value,
    hoveredValue,
    displayValue,
    max,
    allowHalf,
    allowClear,
    orientation,
    direction,
    isDisabled,
    isReadOnly,
    formControl,
    dataset,
    rootRef,
    registerItem,
    setValue,
    setHoveredValue,
    commitItemValue,
    handleItemPointerMove,
    handleItemPointerEnter,
    handleRootKeyDown,
    getItemState,
  };
}
