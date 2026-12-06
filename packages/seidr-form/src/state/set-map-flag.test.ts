import { createValue } from "@fimbul-works/seidr";
import { describe, expect, it, vi } from "vitest";
import { setMapFlag } from "./set-map-flag.js";

describe("setMapFlag", () => {
  it("adds and removes boolean flags while skipping redundant writes", () => {
    const state = createValue<Record<string, boolean>>({}, { id: "test-map-flag", hydrate: false });
    const watcher = vi.fn();
    const unwatch = state.watch(watcher);

    setMapFlag(state, "email", true);
    expect(state()).toEqual({ email: true });
    expect(watcher).toHaveBeenCalledTimes(1);

    setMapFlag(state, "email", true);
    expect(watcher).toHaveBeenCalledTimes(1);

    setMapFlag(state, "email", false);
    expect(state()).toEqual({});
    expect(watcher).toHaveBeenCalledTimes(2);

    setMapFlag(state, "email", false);
    expect(watcher).toHaveBeenCalledTimes(2);

    unwatch();
    state.destroy();
  });
});
