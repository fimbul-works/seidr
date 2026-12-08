import { describe, expect, it } from "vitest";
import { issuePathToKey } from "./issue-path-to-key.js";

describe("issuePathToKey", () => {
  it("returns empty string for missing or empty paths", () => {
    expect(issuePathToKey()).toBe("");
    expect(issuePathToKey([])).toBe("");
  });

  it("joins primitive keys, path segment objects, and symbols", () => {
    expect(issuePathToKey(["profile", "email"])).toBe("profile.email");
    expect(issuePathToKey([{ key: "items" }, { key: 0 }, { key: "title" }])).toBe("items.0.title");
    expect(issuePathToKey([Symbol("secret")])).toBe("secret");
  });
});
