import { describe, expect, it } from "vitest";
import { parseFieldOutcome } from "./parse-field-outcome.js";

describe("parseFieldOutcome", () => {
  it("returns empty arrays for nullish, empty string, or unrecognized values", () => {
    expect(parseFieldOutcome(undefined)).toEqual({ errors: [], warnings: [] });
    expect(parseFieldOutcome(null)).toEqual({ errors: [], warnings: [] });
    expect(parseFieldOutcome("")).toEqual({ errors: [], warnings: [] });
  });

  it("treats non-empty strings as field errors", () => {
    expect(parseFieldOutcome("Required")).toEqual({ errors: ["Required"], warnings: [] });
  });

  it("extracts error and warning properties from structured FieldValidationResult objects", () => {
    expect(parseFieldOutcome({ error: "Bad", warning: "Careful" })).toEqual({
      errors: ["Bad"],
      warnings: ["Careful"],
    });
    expect(parseFieldOutcome({ error: "", warning: "Only warning" })).toEqual({
      errors: [],
      warnings: ["Only warning"],
    });
  });
});
