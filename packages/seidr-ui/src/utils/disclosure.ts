import { isUndef } from "@fimbul-works/hvat";
import { createValue, isObservable, type ObservableValue, type ReactiveValue, unwrapValue } from "@fimbul-works/seidr";
import { createControlledValue } from "./controlled.js";
import { createDisclosureDataSet, type DisclosureDataSet } from "./dataset.js";
import type { ReactiveBoolean } from "./reactive.js";

/**
 * Configuration options for {@link createDisclosureState}.
 */
export interface DisclosureStateOptions {
  /** Controlled open state (`Value<boolean>`, `DerivedValue<boolean>`, or static boolean). */
  open?: ReactiveValue<boolean>;
  /** Initial open state in uncontrolled mode. @default false */
  defaultOpen?: boolean;
  /** Callback invoked when the open state is requested to change. */
  onOpenChange?: (open: boolean) => void;
  /** Optional disabled flag blocking state transitions. */
  disabled?: ReactiveBoolean;
}

/**
 * Return object from {@link createDisclosureState}.
 */
export interface DisclosureStateResult {
  /** Observable boolean reflecting the current open state. */
  isOpen: ObservableValue<boolean>;
  /** Updates the open state (if not disabled and changed), notifying `onOpenChange`. */
  setIsOpen: (next: boolean | ((prev: boolean) => boolean)) => void;
  /** Opens the disclosure. */
  open: () => void;
  /** Closes the disclosure. */
  close: () => void;
  /** Toggles the disclosure open state. */
  toggle: () => void;
  /** Semantic disclosure dataset attributes (`dataExpanded`, `dataClosed`, optional `dataDisabled`). */
  dataset: DisclosureDataSet;
}

/**
 * Creates a unified controlled/uncontrolled disclosure state coordinator backed by
 * {@link createControlledValue} and {@link createDisclosureDataSet}.
 *
 * Handles uncontrolled mode, writable `Value<boolean>`, read-only `DerivedValue<boolean>`,
 * and static boolean controlled props cleanly without controlled-state desync.
 *
 * @param {DisclosureStateOptions} options - Disclosure state configuration
 * @returns {DisclosureStateResult} Disclosure state coordinator
 */
export function createDisclosureState(options: DisclosureStateOptions = {}): DisclosureStateResult {
  const { open: openProp, defaultOpen = false, onOpenChange, disabled } = options;

  const isBlocked = !isUndef(disabled) ? () => Boolean(unwrapValue(disabled)) : undefined;

  const controlled = createControlledValue<boolean>({
    value: openProp,
    defaultValue: Boolean(defaultOpen),
    onChange: onOpenChange,
    isBlocked,
  });

  const isOpen: ObservableValue<boolean> = isObservable<boolean>(controlled.value)
    ? controlled.value
    : createValue<boolean>(controlled.value, { hydrate: false, readOnly: true });

  const setIsOpen = (next: boolean | ((prev: boolean) => boolean)): void => {
    controlled.setValue(next);
  };

  const open = (): void => {
    controlled.setValue(true);
  };

  const close = (): void => {
    controlled.setValue(false);
  };

  const toggle = (): void => {
    controlled.setValue((prev) => !prev);
  };

  const dataset = createDisclosureDataSet(controlled.value, disabled);

  return {
    isOpen,
    setIsOpen,
    open,
    close,
    toggle,
    dataset,
  };
}
