import { isNullish } from "@fimbul-works/hvat";
import {
  type CleanupFunction,
  getAppState,
  onUnmounted,
  type ReactiveValue,
  SeidrError,
  unwrapValue,
} from "@fimbul-works/seidr";
import { toReadOnlyReactive } from "../utils/reactive.js";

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

interface StackEntry {
  value: ReactiveValue<Direction>;
}

const getDirectionStack = (): StackEntry[] => getAppState().getData<StackEntry[]>(DIRECTION_STACK_KEY, []);

/**
 * Resolves the effective text direction.
 *
 * If a valid direction is provided, it is pushed to the top of the global direction stack,
 * updating the direction for the component and its descendants, and automatically popped
 * when the component unmounts.
 *
 * If called without arguments or with a nullish value, it returns the current direction
 * from the top of the stack (or static `"ltr"` when the stack is empty).
 *
 * @param {ReactiveValue<Direction> | null} [dir] - Optional direction override.
 * @returns {ReactiveValue<Direction>} Static or read-only reactive direction.
 * @throws {SeidrError} If an invalid non-nullish direction is provided.
 *
 * Ported from https://github.com/radix-ui/primitives/blob/main/packages/react/direction/src/direction.tsx
 * MIT License, Copyright (c) WorkOS.
 */
export function useDirection(dir?: ReactiveValue<Direction> | null): ReactiveValue<Direction> {
  const stack = getDirectionStack();
  const unwrapped = unwrapValue(dir);

  if (isNullish(unwrapped)) {
    return stack[stack.length - 1]?.value ?? Direction.LTR;
  }

  if (unwrapped !== "ltr" && unwrapped !== "rtl") {
    throw new SeidrError(`Invalid direction "${unwrapped}": must be "ltr" or "rtl"`);
  }

  const resolved = toReadOnlyReactive(dir as ReactiveValue<Direction>);
  const entry: StackEntry = { value: resolved };
  stack.push(entry);

  const popStack: CleanupFunction = () => {
    const idx = stack.indexOf(entry);
    if (idx > -1) stack.splice(idx, 1);
  };

  onUnmounted(popStack);

  return resolved;
}

/**
 * Returns the current direction from the top of the stack.
 * @returns {Direction}
 */
export const getDirection = (): Direction => {
  const stack = getDirectionStack();
  const top = stack[stack.length - 1];
  return top ? unwrapValue(top.value) : Direction.LTR;
};

/**
 * Resets the direction stack to its initial default state.
 *
 * @internal Used in testing.
 */
export const resetDirection = () => (getDirectionStack().length = 0);
