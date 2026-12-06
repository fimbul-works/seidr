import { describe, expect, it } from "vitest";
import { createFormContext } from "../context/create-form-context.js";
import { reconcileTracker } from "./reconcile-tracker.js";

describe("reconcileTracker", () => {
  it("assigns monotonic keys and preserves keys across updates and truncation", () => {
    const ctx = createFormContext({ initialValues: { items: ["a", "b"] } });

    const first = reconcileTracker(ctx, "items", ["a", "b"]);
    const keys = first.entries.map((e) => e.key);
    expect(keys).toEqual(["items:1", "items:2"]);

    const grown = reconcileTracker(ctx, "items", ["a", "b", "c"]);
    expect(grown.entries.map((e) => e.key)).toEqual(["items:1", "items:2", "items:3"]);

    const shrunk = reconcileTracker(ctx, "items", ["a"]);
    expect(shrunk.entries).toEqual([{ key: "items:1", item: "a" }]);
  });
});
