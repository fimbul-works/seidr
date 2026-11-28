import { isNullish } from "@fimbul-works/hvat";
import {
  type CleanupFunction,
  createValue,
  getAppState,
  type ObservableValue,
  onUnmounted,
  type ReactiveValue,
  SeidrError,
  unwrapValue,
  wrapValue,
} from "@fimbul-works/seidr";

/**
 * Text reading direction constant mapping.
 */
export const Direction = {
  LTR: "ltr",
  RTL: "rtl",
} as const;

/**
 * Text reading direction type.
 */
export type Direction = (typeof Direction)[keyof typeof Direction];

const DIRECTION_STACK_KEY = "seidr-ui.direction:stack";
const DEFAULT_DIRECTION_ID = "seidr-ui.direction:default";

type StackEntry = ObservableValue<Direction>;

const getDirectionStack = (): StackEntry[] => getAppState().getData<StackEntry[]>(DIRECTION_STACK_KEY, []);

/**
 * Resolves the effective text direction.
 *
 * If a valid direction is provided, it is pushed to the top of the global direction stack,
 * updating the direction for the component and its descendants, and automatically popped
 * when the component unmounts.
 *
 * If called without arguments or with a nullish value, it returns the current direction
 * from the top of the stack.
 *
 * @param {ReactiveValue<Direction> | null} [dir] - Optional direction override.
 * @returns {ObservableValue<Direction>} Reactive direction observable.
 * @throws {SeidrError} If an invalid non-nullish direction is provided.
 *
 * Ported from https://github.com/radix-ui/primitives/blob/main/packages/react/direction/src/direction.tsx
 * MIT License, Copyright (c) WorkOS.
 */
export function useDirection(dir?: ReactiveValue<Direction> | null): ObservableValue<Direction> {
  const stack = getDirectionStack();
  const unwrapped = unwrapValue(dir);

  if (isNullish(unwrapped)) {
    return (
      stack[stack.length - 1] ??
      createValue<Direction>(Direction.LTR, { id: DEFAULT_DIRECTION_ID, hydrate: false, readOnly: true })
    );
  }

  if (unwrapped !== "ltr" && unwrapped !== "rtl") {
    throw new SeidrError(`Invalid direction "${unwrapped}": must be "ltr" or "rtl"`);
  }

  const entry = wrapValue<Direction>(dir as ReactiveValue<Direction>);
  stack.push(entry);

  const popStack: CleanupFunction = () => {
    const idx = stack.indexOf(entry);
    if (idx > -1) stack.splice(idx, 1);
  };

  onUnmounted(popStack);

  return entry;
}

/**
 * Returns the current direction from the top of the stack.
 * @returns {Direction}
 */
export const getDirection = (): Direction => {
  const stack = getDirectionStack();
  const top = stack[stack.length - 1];
  return top ? top() : Direction.LTR;
};

/**
 * Resets the direction stack to its initial default state.
 *
 * @internal Used in testing.
 */
export const resetDirection = () => (getDirectionStack().length = 0);
