import { describe, expect, it } from "vitest";
import { getAtPath } from "./get-at-path.js";

describe("getAtPath", () => {
  it("reads nested objects and array indices safely", () => {
    const obj = { user: { name: "Ada" }, items: [{ title: "First" }, { title: "Second" }] };

    expect(getAtPath(obj, [])).toBe(obj);
    expect(getAtPath(obj, ["user", "name"])).toBe("Ada");
    expect(getAtPath(obj, ["items", 1, "title"])).toBe("Second");
    expect(getAtPath(obj, ["missing", "nested"])).toBeUndefined();
    expect(getAtPath(null, ["user"])).toBeUndefined();
    expect(getAtPath(obj, ["__proto__", "polluted"])).toBeUndefined();
  });
});
