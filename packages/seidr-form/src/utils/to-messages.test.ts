import { describe, expect, it } from "vitest";
import { toMessages } from "./to-messages.js";

describe("toMessages", () => {
  it("returns an empty array for undefined or empty string", () => {
    expect(toMessages(undefined)).toEqual([]);
    expect(toMessages("")).toEqual([]);
  });

  it("wraps a non-empty string in an array", () => {
    expect(toMessages("Required")).toEqual(["Required"]);
  });

  it("filters empty entries out of message arrays", () => {
    expect(toMessages(["Required", "", "Too short"])).toEqual(["Required", "Too short"]);
  });
});
