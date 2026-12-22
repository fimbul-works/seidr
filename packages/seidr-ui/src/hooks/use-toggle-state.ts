import { type ReactiveValue, unwrapValue } from "@fimbul-works/seidr";
import { createControlledValue } from "../utils/controlled.js";
import { toReadOnlyReactive } from "../utils/reactive.js";

export interface UseToggleStateProps {
  /** The controlled selected state. */
  isSelected?: ReactiveValue<boolean>;

  /** The default selected state when initially rendered (uncontrolled). */
  defaultIsSelected?: boolean;

  /** Whether the selected state cannot be changed by the user. */
  isDisabled?: ReactiveValue<boolean>;

  /** Whether the selected state is read-only. */
  isReadOnly?: ReactiveValue<boolean>;

  /** Event handler called when the selected state changes. */
  onSelectedChange?: (isSelected: boolean) => void;
}

export interface UseToggleStateResult {
  /** Static or read-only reactive selected state. */
  isSelected: ReactiveValue<boolean>;

  /** Updates the selected state. */
  setIsSelected: (isSelected: boolean) => void;

  /** Toggle the selected state. */
  toggle: () => void;
}

/**
 * Provides state management for toggle components like checkboxes, switches, and toggle buttons.
 *
 * Ported from Kobalte's createToggleState primitive.
 */
export function useToggleState({
  isSelected,
  defaultIsSelected = false,
  isDisabled,
  isReadOnly,
  onSelectedChange,
}: UseToggleStateProps = {}): UseToggleStateResult {
  const isBlocked = () => Boolean(unwrapValue(isReadOnly) || unwrapValue(isDisabled));

  const controlled = createControlledValue<boolean>({
    value: isSelected,
    defaultValue: defaultIsSelected,
    onChange: onSelectedChange,
    isBlocked,
  });

  const exposedIsSelected: ReactiveValue<boolean> = toReadOnlyReactive(controlled.value);

  return {
    isSelected: exposedIsSelected,
    setIsSelected(value: boolean) {
      controlled.setValue(value);
    },
    toggle() {
      controlled.setValue((prev) => !prev);
    },
  };
}
