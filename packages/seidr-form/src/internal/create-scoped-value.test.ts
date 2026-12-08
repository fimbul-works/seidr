import { describe, expect, it } from "vitest";
import type { InternalFormStore } from "../types.js";
import { createScopedValue } from "./create-scoped-value.js";

describe("createScopedValue", () => {
  it("creates incrementing non-hydrated values scoped to the store id", () => {
    const store = { id: "form-1", seq: 0 } as unknown as InternalFormStore<Record<string, unknown>, unknown>;
    const v1 = createScopedValue(store, "alpha");
    const v2 = createScopedValue(store, 42);

    expect(v1()).toBe("alpha");
    expect(v2()).toBe(42);
    expect(v1.id).toBe("form-1-1");
    expect(v2.id).toBe("form-1-2");
    expect(store.seq).toBe(2);
  });
});
