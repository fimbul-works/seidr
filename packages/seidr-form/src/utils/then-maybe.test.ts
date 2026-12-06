import { describe, expect, it } from "vitest";
import { thenMaybe } from "./then-maybe.js";

describe("thenMaybe", () => {
  it("executes synchronously when given a non-promise value", () => {
    const result = thenMaybe(2, (n) => n * 3);
    expect(result).toBe(6);
  });

  it("chains asynchronously when given a promise", async () => {
    const result = thenMaybe(Promise.resolve(2), (n) => n * 3);
    expect(result).toBeInstanceOf(Promise);
    await expect(result).resolves.toBe(6);
  });

  it("propagates async continuations returned from sync inputs", async () => {
    const result = thenMaybe(4, (n) => Promise.resolve(n + 1));
    expect(result).toBeInstanceOf(Promise);
    await expect(result).resolves.toBe(5);
  });
});
