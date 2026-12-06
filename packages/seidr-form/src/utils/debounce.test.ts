import { afterEach, describe, expect, it, vi } from "vitest";
import { debounce } from "./debounce.js";

describe("debounce", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("delays execution until waitMs elapses after the last call", () => {
    vi.useFakeTimers();
    const spy = vi.fn<(val: string) => void>();
    const fn = debounce(spy, 150);

    fn("a");
    vi.advanceTimersByTime(100);
    expect(spy).not.toHaveBeenCalled();

    fn("b");
    vi.advanceTimersByTime(100);
    expect(spy).not.toHaveBeenCalled();

    vi.advanceTimersByTime(50);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith("b");
  });

  it("cancels pending invocation when cancel() is called", () => {
    vi.useFakeTimers();
    const spy = vi.fn();
    const fn = debounce(spy, 200);

    fn();
    vi.advanceTimersByTime(100);
    fn.cancel();
    vi.advanceTimersByTime(500);

    expect(spy).not.toHaveBeenCalled();
  });
});
