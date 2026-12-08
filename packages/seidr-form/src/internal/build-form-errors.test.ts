import { describe, expect, it } from "vitest";
import type { PendingFieldError } from "../types.js";
import { buildFormErrors } from "./build-form-errors.js";

describe("buildFormErrors", () => {
  it("returns empty array when no root or field errors exist", () => {
    expect(buildFormErrors([], new Map())).toEqual([]);
  });

  it("omits path property on root errors", () => {
    const errors = buildFormErrors(["Root failure"], new Map());
    expect(errors).toEqual([{ message: "Root failure" }]);
    expect("path" in errors[0]).toBe(false);
  });

  it("combines root errors and multi-message field errors preserving paths", () => {
    const fieldErrors = new Map<string, PendingFieldError>([
      ["email", { path: ["email"], errors: ["Required", "Invalid email"] }],
      ["items.0.title", { path: ["items", 0, "title"], errors: ["Too short"] }],
    ]);

    expect(buildFormErrors(["Form invalid"], fieldErrors)).toEqual([
      { message: "Form invalid" },
      { message: "Required", path: ["email"] },
      { message: "Invalid email", path: ["email"] },
      { message: "Too short", path: ["items", 0, "title"] },
    ]);
  });
});
