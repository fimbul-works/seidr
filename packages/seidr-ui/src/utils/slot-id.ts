import {
  type CleanupFunction,
  isObservable,
  type ObservableValue,
  type ReactiveValue,
  type Value,
} from "@fimbul-works/seidr";

export interface CreateSlotIdRegistrarOptions<T extends string | undefined = string | undefined> {
  /** Optional derived/alias observable that should be ignored to avoid self-registration loops. */
  selfRef?: ObservableValue<string>;

  /** Value restored when the registered slot unmounts or emits nullish. @default undefined */
  fallback?: T;
}

export type SlotIdRegistrar = (newId: ReactiveValue<string> | ObservableValue<string | undefined>) => CleanupFunction;

/**
 * Creates a mount-time ID registrar for an accessible ARIA slot (`labelId`, `contentId`, etc.).
 * Supports static strings and reactive observables, guards against self-registration and stale
 * unmounts, and restores `fallback` on cleanup.
 */
export function createSlotIdRegistrar<T extends string | undefined = string | undefined>(
  target: Value<T>,
  options: CreateSlotIdRegistrarOptions<T> = {},
): SlotIdRegistrar {
  const { selfRef } = options;
  const fallback = (options.fallback ?? undefined) as T;

  return (newId) => {
    if (newId === target || (selfRef && newId === selfRef)) {
      return () => {};
    }

    if (isObservable<string | undefined>(newId)) {
      const unbind = newId.bind((val) => {
        target((val ?? fallback) as T);
      });
      return () => {
        unbind();
        target(fallback);
      };
    }

    target(newId as T);
    return () => {
      if (target() === newId) {
        target(fallback);
      }
    };
  };
}
