import { describe, expect, it } from "vitest";
import { setAtPath } from "./set-at-path.js";

describe("setAtPath", () => {
  it("immutably updates nested object and array segments", () => {
    const initial = { user: { name: "Ada" }, items: [{ title: "A" }] };
    const next = setAtPath(initial, ["items", 1, "title"], "B");

    expect(next).not.toBe(initial);
    expect(next.user).toBe(initial.user);
    expect(next.items).toEqual([{ title: "A" }, { title: "B" }]);
    expect(initial.items).toEqual([{ title: "A" }]);

    // Creates missing objects and arrays automatically
    expect(setAtPath({}, ["nested", 0, "label"], "created")).toEqual({
      nested: [{ label: "created" }],
    });

    // Shallow copies root when path is empty
    expect(setAtPath({ a: 1 }, [], { b: 2 })).toEqual({ b: 2 });

    // Guards against prototype pollution
    expect(setAtPath({ ok: true }, ["__proto__", "evil"], true)).toEqual({ ok: true });
    expect(({} as Record<string, unknown>).evil).toBeUndefined();
  });
});
