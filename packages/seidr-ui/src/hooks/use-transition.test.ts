import { createValue, isValue, unwrapValue } from "@fimbul-works/seidr";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useTransition } from "./use-transition.js";

const testTransition = {
  in: { opacity: 1, transform: "scale(1)" },
  out: { opacity: 0, transform: "scale(0.9)" },
  common: { "transform-origin": "top" },
};

describe("useTransition", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("returns static values with zero allocation when shouldMount is static false", () => {
    const { keepMounted, style } = useTransition(false, {
      transition: testTransition,
      duration: 100,
    });

    expect(isValue(keepMounted)).toBe(false);
    expect(isValue(style)).toBe(false);
    expect(unwrapValue(keepMounted)).toBe(false);
    expect(unwrapValue(style).opacity).toBe(0);
  });

  it("returns static values with zero allocation when shouldMount is static true", () => {
    const { keepMounted, style } = useTransition(true, {
      transition: testTransition,
      duration: 100,
    });

    expect(isValue(keepMounted)).toBe(false);
    expect(isValue(style)).toBe(false);
    expect(unwrapValue(keepMounted)).toBe(true);
    expect(unwrapValue(style).opacity).toBe(1);
  });

  it("transitions through phases when shouldMount changes to true", () => {
    const shouldMount = createValue(false);
    const onBeforeEnter = vi.fn();
    const onAfterEnter = vi.fn();

    const { keepMounted, style } = useTransition(shouldMount, {
      transition: testTransition,
      duration: 200,
      delay: 20,
      onBeforeEnter,
      onAfterEnter,
    });

    expect(isValue(keepMounted) && keepMounted.isDerived).toBe(true);
    expect(isValue(style) && style.isDerived).toBe(true);
    expect(unwrapValue(keepMounted)).toBe(false);

    // Trigger enter
    shouldMount(true);
    expect(unwrapValue(keepMounted)).toBe(true); // mounted immediately in beforeEnter
    expect(unwrapValue(style).opacity).toBe(0); // beforeEnter phase maps to "out"

    // Advance to enter phase (after delay)
    vi.advanceTimersByTime(20);
    expect(onBeforeEnter).toHaveBeenCalledTimes(1);
    expect(unwrapValue(style).opacity).toBe(1); // enter phase maps to "in"

    // Advance to afterEnter phase (after delay + duration)
    vi.advanceTimersByTime(200);
    expect(onAfterEnter).toHaveBeenCalledTimes(1);
    expect(unwrapValue(keepMounted)).toBe(true);
  });

  it("keeps mounted during exit transition until duration completes", () => {
    const shouldMount = createValue(true);
    const onBeforeExit = vi.fn();
    const onAfterExit = vi.fn();

    const { keepMounted, style } = useTransition(shouldMount, {
      transition: testTransition,
      duration: 150,
      delay: 10,
      onBeforeExit,
      onAfterExit,
    });

    expect(unwrapValue(keepMounted)).toBe(true);

    // Trigger exit
    shouldMount(false);

    // Keep mounted during beforeExit
    expect(unwrapValue(keepMounted)).toBe(true);

    // Advance delay
    vi.advanceTimersByTime(10);
    expect(onBeforeExit).toHaveBeenCalledTimes(1);
    expect(unwrapValue(keepMounted)).toBe(true);
    expect(unwrapValue(style).opacity).toBe(0); // exit phase maps to "out"

    // Advance duration
    vi.advanceTimersByTime(150);
    expect(onAfterExit).toHaveBeenCalledTimes(1);
    expect(unwrapValue(keepMounted)).toBe(false); // Finally unmounted afterExit
  });

  it("supports read-only DerivedValue<boolean> without mutating it", () => {
    const source = createValue(false);
    const derived = source.as((v) => v);
    const { keepMounted, style } = useTransition(derived, {
      transition: testTransition,
      duration: 100,
      delay: 10,
    });

    expect(unwrapValue(keepMounted)).toBe(false);
    source(true);
    expect(unwrapValue(keepMounted)).toBe(true);
    vi.advanceTimersByTime(110);
    expect(unwrapValue(style).opacity).toBe(1);
  });
});
