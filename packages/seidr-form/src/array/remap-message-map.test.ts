import { describe, expect, it } from "vitest";
import { remapMessageMap } from "./remap-message-map.js";

describe("remapMessageMap", () => {
  it("rekeys array-prefixed entries, drops removed items, and preserves other paths", () => {
    const map = new Map<string, string[]>([
      ["email", ["Required"]],
      ["items.0.name", ["Err 0"]],
      ["items.1.name", ["Err 1"]],
      ["items.2.name", ["Err 2"]],
    ]);

    remapMessageMap(map, "items", (idx) => (idx === 1 ? null : idx > 1 ? idx - 1 : idx));

    expect(Array.from(map.entries())).toEqual([
      ["email", ["Required"]],
      ["items.0.name", ["Err 0"]],
      ["items.1.name", ["Err 2"]],
    ]);
  });
});
