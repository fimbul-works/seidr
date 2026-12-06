import { describe, expect, it } from "vitest";
import { appendBucketMessage } from "./append-bucket-message.js";

describe("appendBucketMessage", () => {
  it("ignores empty messages", () => {
    const bucket = new Map<string, string[]>();
    appendBucketMessage(bucket, "email", "");
    expect(bucket.has("email")).toBe(false);
  });

  it("creates a new array for a fresh path and appends distinct messages", () => {
    const bucket = new Map<string, string[]>();
    appendBucketMessage(bucket, "email", "Required");
    appendBucketMessage(bucket, "email", "Invalid email");
    expect(bucket.get("email")).toEqual(["Required", "Invalid email"]);
  });

  it("deduplicates identical messages on the same path", () => {
    const bucket = new Map<string, string[]>();
    appendBucketMessage(bucket, "email", "Required");
    appendBucketMessage(bucket, "email", "Required");
    expect(bucket.get("email")).toEqual(["Required"]);
  });
});
