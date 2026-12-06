import { describe, expect, it } from "vitest";
import { cloneValue, deepEqual, getByPath, normalizePath, setByPath, splitPath } from "./path.js";

describe("path utilities", () => {
  it("normalizes dot and bracket path notation", () => {
    expect(normalizePath("user.email")).toBe("user.email");
    expect(normalizePath("items[0].title")).toBe("items.0.title");
    expect(normalizePath(`matrix['row']["col"]`)).toBe("matrix.row.col");
    expect(normalizePath(".leading..dots.")).toBe("leading.dots");
    expect(normalizePath("")).toBe("");
    expect(splitPath("items[1].tags[0]")).toEqual(["items", "1", "tags", "0"]);
  });

  it("reads nested properties safely via getByPath", () => {
    const data = {
      user: { name: "Ada", roles: ["admin", "editor"] },
      items: [{ title: "First" }, { title: "Second" }],
    };

    expect(getByPath(data, "")).toBe(data);
    expect(getByPath(data, "user.name")).toBe("Ada");
    expect(getByPath(data, "user.roles[1]")).toBe("editor");
    expect(getByPath(data, "items.0.title")).toBe("First");
    expect(getByPath(data, "user.missing.deep")).toBeUndefined();
    expect(getByPath(data, "items.invalidKey")).toBeUndefined();
    expect(getByPath(data, "__proto__.polluted")).toBeUndefined();
  });

  it("immutably updates nested objects and arrays via setByPath", () => {
    const initial = { user: { name: "Ada" }, items: [{ qty: 1 }, { qty: 2 }] };
    const updated = setByPath(initial, "items[1].qty", 5);

    expect(updated).not.toBe(initial);
    expect(updated.user).toBe(initial.user);
    expect(updated.items[1]).toEqual({ qty: 5 });
    expect(initial.items[1]).toEqual({ qty: 2 });

    // Creates missing intermediate objects and arrays
    const created = setByPath({} as Record<string, unknown>, "nested.list[0].label", "created");
    expect(created).toEqual({ nested: { list: [{ label: "created" }] } });

    // Guards against prototype pollution segments
    const safe = setByPath({ ok: true }, "__proto__.evil", true);
    expect(({} as Record<string, unknown>).evil).toBeUndefined();
    expect(safe).toEqual({ ok: true });
  });

  it("deep clones plain data while preserving File/Blob references", () => {
    const file = new File(["hello"], "note.txt", { type: "text/plain" });
    const createdAt = new Date(1_700_000_000_000);
    const map = new Map([["a", { count: 1 }]]);
    const set = new Set(["x", "y"]);

    const src = {
      file,
      createdAt,
      pattern: /abc/gi,
      map,
      set,
      list: [{ nested: "val" }],
    };

    const copy = cloneValue(src);
    expect(copy).not.toBe(src);
    expect(copy.file).toBe(file);
    expect(copy.createdAt).not.toBe(createdAt);
    expect(copy.createdAt.getTime()).toBe(createdAt.getTime());
    expect(copy.pattern).not.toBe(src.pattern);
    expect(copy.pattern.source).toBe("abc");
    expect(copy.list[0]).not.toBe(src.list[0]);
    expect(deepEqual(copy, src)).toBe(true);

    copy.list[0]!.nested = "changed";
    expect(src.list[0]!.nested).toBe("val");
    expect(deepEqual(copy, src)).toBe(false);
  });

  it("compares dates, regexes, arrays, maps, sets, and plain objects accurately", () => {
    expect(deepEqual({ a: 1, b: [2, 3] }, { a: 1, b: [2, 3] })).toBe(true);
    expect(deepEqual({ a: 1, b: [2, 3] }, { a: 1, b: [2, 4] })).toBe(false);
    expect(deepEqual(new Date(100), new Date(100))).toBe(true);
    expect(deepEqual(new Date(100), new Date(200))).toBe(false);
    expect(deepEqual(/foo/i, /foo/i)).toBe(true);
    expect(deepEqual(/foo/i, /foo/g)).toBe(false);
    expect(deepEqual(new Map([["k", 1]]), new Map([["k", 1]]))).toBe(true);
    expect(deepEqual(new Set([1, 2]), new Set([1, 3]))).toBe(false);
    expect(deepEqual(Number.NaN, Number.NaN)).toBe(true);
  });
});
