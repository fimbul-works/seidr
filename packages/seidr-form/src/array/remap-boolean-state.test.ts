import { createValue } from "@fimbul-works/seidr";
import { describe, expect, it } from "vitest";
import { remapBooleanState } from "./remap-boolean-state.js";

describe("remapBooleanState", () => {
  it("remaps boolean flags under arrayPath and preserves unrelated flags", () => {
    const state = createValue<Record<string, boolean>>(
      {
        email: true,
        "items.0.name": true,
        "items.1.name": true,
      },
      { id: "test-remap-bool", hydrate: false },
    );

    remapBooleanState(state, "items", (idx) => idx + 1);

    expect(state()).toEqual({
      email: true,
      "items.1.name": true,
      "items.2.name": true,
    });

    state.destroy();
  });
});
