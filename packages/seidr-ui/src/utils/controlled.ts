import { isFn, isUndef } from "@fimbul-works/hvat";
import { createValue, type DerivedValue, type ReactiveValue, unwrapValue, type Value } from "@fimbul-works/seidr";
import { toReadOnlyReactive } from "./reactive.js";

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
  /** Called with the proposed next value when `setValue` or `reset` requests a change. */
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
  /** Read-only derived observable (`DerivedValue<T>`), or static scalar `T` when controlled by a static value. */
  value: T | DerivedValue<T>;
  /** Synchronously reads the current value. */
  get: () => T;
  /** Proposes a new value if unblocked and changed (`!Object.is`). Mutates internal state only when uncontrolled; always notifies `onChange`. */
  setValue: (next: T | ((prev: T) => T)) => void;
  /** Resets to `next` (defaults to `defaultValue`), bypassing `isBlocked`. Mutates internal state only when uncontrolled; always notifies `onChange` if changed. */
  reset: (next?: T) => void;
}

/**
 * Creates an uncontrolled or strictly one-way controlled state coordinator matching
 * Kobalte's `@solid-primitives/controlled-signal` contract:
 *
 * 1. **Uncontrolled** (`value === undefined`): allocates an internal `Value<T>(defaultValue, { hydrate: false })`,
 *    exposes a read-only `DerivedValue<T>`, mutates internal state on `setValue`/`reset`, and calls `onChange`.
 * 2. **Controlled** (`value !== undefined`, including `null`): never mutates the caller's `Value<T>` directly.
 *    Exposes a read-only view (`toReadOnlyReactive(value)` — `DerivedValue<T>` for observables, raw `T` for static
 *    scalars) and only invokes `onChange(next)` so the parent can accept, transform, or reject updates.
 *    For explicit zero-boilerplate two-way binding, callers pass `onChange: myValue`.
 *
 * @template T - Underlying state value type
 * @param {ControlledValueOptions<T>} options - Configuration options
 * @returns {ControlledValueResult<T>} Controlled value coordinator
 */
export function createControlledValue<T>(options: ControlledValueOptions<T>): ControlledValueResult<T> {
  const { value: externalValue, defaultValue, onChange, isBlocked } = options;

  let writableState: Value<T> | undefined;
  let exposedValue: T | DerivedValue<T>;

  if (isUndef(externalValue)) {
    writableState = createValue<T>(defaultValue, { hydrate: false });
    exposedValue = writableState.as((v) => v);
  } else {
    exposedValue = toReadOnlyReactive<T>(externalValue);
  }

  const get = (): T => unwrapValue(exposedValue) as T;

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
