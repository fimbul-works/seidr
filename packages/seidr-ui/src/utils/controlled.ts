import { isFn } from "@fimbul-works/hvat";
import {
  createValue,
  isObservable,
  isValue,
  type ObservableValue,
  type ReactiveValue,
  type Value,
} from "@fimbul-works/seidr";

/**
 * Options for {@link createControlledValue}.
 *
 * @template T - Underlying state value type
 */
export interface ControlledValueOptions<T> {
  /** Controlled value (`Value<T>`, `DerivedValue<T>`, or static scalar `T`), or `undefined` for uncontrolled mode. */
  value?: ReactiveValue<T>;
  /** Initial value when uncontrolled, and default value used by `reset()`. */
  defaultValue: T;
  /** Called with the next value when `setValue` or `reset` produces a new value. */
  onChange?: (value: T) => void;
  /** Optional guard checked by `setValue` (bypassed by `reset`). */
  isBlocked?: () => boolean;
}

/**
 * Return object from {@link createControlledValue}.
 *
 * @template T - Underlying state value type
 */
export interface ControlledValueResult<T> {
  /** Observable value (or static scalar when controlled by a static scalar). */
  value: T | ObservableValue<T>;
  /** Synchronously reads the current value. */
  get: () => T;
  /** Updates the value if unblocked and changed (`!Object.is`), then notifies `onChange`. */
  setValue: (next: T | ((prev: T) => T)) => void;
  /** Resets to `next` (defaults to `defaultValue`), bypassing `isBlocked`, and notifies `onChange` if changed. */
  reset: (next?: T) => void;
}

/**
 * Creates a controlled or uncontrolled state coordinator fixed at creation time across four modes:
 * 1. Uncontrolled (`value === undefined`): allocates an internal `Value<T>(defaultValue, { hydrate: false })`.
 * 2. Writable `Value<T>`: mutates the caller's `Value<T>` directly and calls `onChange`.
 * 3. Read-only `DerivedValue<T>`: never mutates the derived value; calls `onChange` on proposed changes.
 * 4. Static scalar `T`: keeps `value` static (zero observable allocation) and calls `onChange` on proposed changes.
 *
 * @template T - Underlying state value type
 * @param {ControlledValueOptions<T>} options - Configuration options
 * @returns {ControlledValueResult<T>} Controlled value coordinator
 */
export function createControlledValue<T>(options: ControlledValueOptions<T>): ControlledValueResult<T> {
  const { value: externalValue, defaultValue, onChange, isBlocked } = options;

  let writableState: Value<T> | undefined;
  let exposedValue: T | ObservableValue<T>;

  if (externalValue === undefined) {
    writableState = createValue<T>(defaultValue, { hydrate: false });
    exposedValue = writableState;
  } else if (isValue<T>(externalValue)) {
    if (!externalValue.isDerived) {
      writableState = externalValue;
    }
    exposedValue = externalValue;
  } else {
    exposedValue = externalValue as T;
  }

  const get = (): T => (isObservable<T>(exposedValue) ? exposedValue() : exposedValue);

  const commit = (next: T): void => {
    const prev = get();
    if (Object.is(prev, next)) {
      return;
    }
    if (writableState) {
      writableState(next);
    }
    onChange?.(next);
  };

  const setValue = (next: T | ((prev: T) => T)): void => {
    if (isBlocked?.()) {
      return;
    }
    const prev = get();
    const resolved = isFn(next) ? next(prev) : next;
    commit(resolved);
  };

  const reset = (next: T = defaultValue): void => {
    commit(next);
  };

  return {
    value: exposedValue,
    get,
    setValue,
    reset,
  };
}
