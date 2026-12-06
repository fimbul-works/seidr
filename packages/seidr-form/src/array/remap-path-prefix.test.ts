import { describe, expect, it } from "vitest";
import { remapPathPrefix } from "./remap-path-prefix.js";

describe("remapPathPrefix", () => {
  it("leaves unrelated paths or non-numeric segments unchanged", () => {
    expect(remapPathPrefix("user.name", "items", () => 1)).toBe("user.name");
    expect(remapPathPrefix("items.length", "items", () => 1)).toBe("items.length");
  });

  it("remaps array index and preserves nested suffix", () => {
    expect(remapPathPrefix("items.2.title", "items", (idx) => idx - 1)).toBe("items.1.title");
    expect(remapPathPrefix("items.0", "items", () => 3)).toBe("items.3");
  });

  it("returns null when mapper returns null", () => {
    expect(remapPathPrefix("items.1.title", "items", (idx) => (idx === 1 ? null : idx))).toBeNull();
  });
});
