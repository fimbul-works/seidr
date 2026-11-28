import { isFn } from "@fimbul-works/hvat";
import { isValue, type ReactiveValue, type Value, wrapValue } from "@fimbul-works/seidr";

export interface UseControllableValueProps<T> {
  /** The value to be used, in controlled mode. */
  value?: ReactiveValue<T>;

  /** The default value to be used, in uncontrolled mode. */
  defaultValue?: T;

  /** A function that will be called when the value changes. */
  onChange?: (value: T) => void;
}

/**
 * Manages controlled vs uncontrolled state with `onChange` notification.
 *
 * Calling `val()` reads the current value.
 * Calling `val(next)` or `val((prev) => next)` updates it (unless backed by a read-only `DerivedValue`) and invokes `onChange`.
 */
export function useControllableValue<T>({ value, defaultValue, onChange }: UseControllableValueProps<T>): Value<T> {
  if (isValue<T>(value) && value.isDerived) {
    if (isFn(onChange)) {
      value.watch(onChange);
    }

    return new Proxy(value as unknown as Value<T>, {
      apply(target, _thisArg, args) {
        if (args.length === 0) {
          return target();
        }
        const prev = target();
        const rawNext = args[0] as T | ((prevValue: T) => T);
        const next = isFn(rawNext) ? rawNext(prev) : rawNext;
        if (!Object.is(prev, next)) {
          onChange?.(next);
        }
        return prev;
      },
    });
  }

  const state = wrapValue<T>((value ?? defaultValue) as T | Value<T>, {
    hydrate: false,
  });

  if (isFn(onChange)) {
    state.watch(onChange);
  }

  return state;
}

/**
 * Controllable boolean value with fallback of `false`.
 */
export function useControllableBooleanValue(props: UseControllableValueProps<boolean>): Value<boolean> {
  return useControllableValue<boolean>({
    ...props,
    defaultValue: props.defaultValue ?? false,
  });
}
