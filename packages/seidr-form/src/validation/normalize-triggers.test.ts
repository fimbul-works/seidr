import { describe, expect, it } from "vitest";
import { normalizeTriggers } from "./normalize-triggers.js";

describe("normalizeTriggers", () => {
  it("uses fallback triggers when value is undefined", () => {
    expect(Array.from(normalizeTriggers(undefined, ["submit", "blur"]))).toEqual(["submit", "blur"]);
  });

  it("wraps a single trigger in a Set", () => {
    expect(Array.from(normalizeTriggers("blur", ["submit"]))).toEqual(["blur"]);
  });

  it("deduplicates array triggers in a Set", () => {
    expect(Array.from(normalizeTriggers(["change", "blur", "change"], ["submit"]))).toEqual(["change", "blur"]);
  });
});
