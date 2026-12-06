import { describe, expect, it } from "vitest";
import { mergeBuckets } from "./merge-buckets.js";

describe("mergeBuckets", () => {
  it("merges multiple buckets, skips empty entries, and deduplicates messages", () => {
    const a = new Map<string, string[]>([
      ["email", ["Required"]],
      ["empty", []],
    ]);
    const b = new Map<string, string[]>([
      ["email", ["Required", "Too short"]],
      ["name", ["Missing"]],
    ]);

    expect(mergeBuckets(a, b)).toEqual({
      email: ["Required", "Too short"],
      name: ["Missing"],
    });
  });
});
