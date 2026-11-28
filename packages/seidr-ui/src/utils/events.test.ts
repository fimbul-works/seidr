import { createValue } from "@fimbul-works/seidr";
import { describe, expect, it, vi } from "vitest";
import { composeEventHandlers } from "./events.js";

describe("composeEventHandlers", () => {
  it("calls userHandler before internalHandler", () => {
    const order: string[] = [];
    const userHandler = vi.fn(() => order.push("user"));
    const internalHandler = vi.fn(() => order.push("internal"));

    const composed = composeEventHandlers(userHandler, internalHandler);
    const event = new Event("click", { cancelable: true });
    composed(event);

    expect(order).toEqual(["user", "internal"]);
    expect(userHandler).toHaveBeenCalledWith(event);
    expect(internalHandler).toHaveBeenCalledWith(event);
  });

  it("handles undefined and null userHandler cleanly", () => {
    const internalHandler = vi.fn();
    const event = new Event("click");

    composeEventHandlers(undefined, internalHandler)(event);
    composeEventHandlers(null, internalHandler)(event);

    expect(internalHandler).toHaveBeenCalledTimes(2);
  });

  it("still calls internalHandler on preventDefault unless checkDefaultPrevented is true", () => {
    const internalDefault = vi.fn();
    const userPrevent = (e: Event) => e.preventDefault();

    const ev1 = new Event("click", { cancelable: true });
    composeEventHandlers(userPrevent, internalDefault)(ev1);
    expect(ev1.defaultPrevented).toBe(true);
    expect(internalDefault).toHaveBeenCalledTimes(1);

    const internalChecked = vi.fn();
    const ev2 = new Event("click", { cancelable: true });
    composeEventHandlers(userPrevent, internalChecked, { checkDefaultPrevented: true })(ev2);
    expect(ev2.defaultPrevented).toBe(true);
    expect(internalChecked).not.toHaveBeenCalled();
  });

  it("calls internalHandler when checkDefaultPrevented is true and preventDefault was not called", () => {
    const userHandler = vi.fn();
    const internalHandler = vi.fn();

    const composed = composeEventHandlers(userHandler, internalHandler, { checkDefaultPrevented: true });
    const event = new Event("click", { cancelable: true });
    composed(event);

    expect(userHandler).toHaveBeenCalledTimes(1);
    expect(internalHandler).toHaveBeenCalledTimes(1);
  });

  it("unwraps reactive Value userHandler on each invocation", () => {
    const first = vi.fn();
    const second = vi.fn();
    const handlerVal = createValue<((e: Event) => void) | undefined>(first);
    const internalHandler = vi.fn();

    const composed = composeEventHandlers(handlerVal, internalHandler);
    composed(new Event("click"));
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).not.toHaveBeenCalled();

    handlerVal(second);
    composed(new Event("click"));
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);

    handlerVal(undefined);
    composed(new Event("click"));
    expect(internalHandler).toHaveBeenCalledTimes(3);
  });
});
