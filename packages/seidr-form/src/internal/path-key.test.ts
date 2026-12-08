import { describe, expect, it } from "vitest";
import { pathKey } from "./path-key.js";

describe("pathKey", () => {
  it("joins string and numeric tuple segments into a dot key", () => {
    expect(pathKey([])).toBe("");
    expect(pathKey(["email"])).toBe("email");
    expect(pathKey(["items", 0, "title"])).toBe("items.0.title");
  });
});
