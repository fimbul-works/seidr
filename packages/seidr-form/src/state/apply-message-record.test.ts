import { describe, expect, it } from "vitest";
import { applyMessageRecord } from "./apply-message-record.js";

describe("applyMessageRecord", () => {
  it("normalizes bracket paths and skips root/empty keys", () => {
    const bucket = new Map<string, string[]>();
    applyMessageRecord(bucket, {
      "": "Ignored root",
      "items[0].name": "Required",
      tags: ["First", "", "Second"],
    });
    expect(bucket.has("")).toBe(false);
    expect(bucket.get("items.0.name")).toEqual(["Required"]);
    expect(bucket.get("tags")).toEqual(["First", "Second"]);
  });
});
