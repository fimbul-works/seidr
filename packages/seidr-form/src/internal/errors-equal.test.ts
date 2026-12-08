import { describe, expect, it } from "vitest";
import { errorsEqual } from "./errors-equal.js";

describe("errorsEqual", () => {
  it("returns true only for matching string error arrays", () => {
    expect(errorsEqual([], [])).toBe(true);
    expect(errorsEqual(["A", "B"], ["A", "B"])).toBe(true);
    expect(errorsEqual(["A"], ["B"])).toBe(false);
    expect(errorsEqual(["A"], ["A", "B"])).toBe(false);
  });
});
