import { describe, expect, it } from "vitest";
import { issuePathToFormPath } from "./issue-path-to-form-path.js";

describe("issuePathToFormPath", () => {
  it("returns undefined for empty or missing paths", () => {
    expect(issuePathToFormPath(undefined)).toBeUndefined();
    expect(issuePathToFormPath([])).toBeUndefined();
  });

  it("preserves string and number segments and unwraps path segment objects and symbols", () => {
    expect(issuePathToFormPath(["items", 0, "title"])).toEqual(["items", 0, "title"]);
    expect(issuePathToFormPath([{ key: "tags" }, { key: 2 }, { key: "label" }])).toEqual(["tags", 2, "label"]);
    expect(issuePathToFormPath([Symbol("sym"), Symbol()])).toEqual(["sym", "Symbol()"]);
  });
});
