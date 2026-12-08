import { describe, expect, it } from "vitest";
import { createAbortable } from "./abortable.js";

describe("createAbortable", () => {
  it("aborts previous signal whenever next() is called", () => {
    const abortable = createAbortable();
    expect(abortable.signal).toBeUndefined();

    const sig1 = abortable.next();
    expect(sig1.aborted).toBe(false);
    expect(abortable.signal).toBe(sig1);

    const sig2 = abortable.next();
    expect(sig1.aborted).toBe(true);
    expect(sig2.aborted).toBe(false);
    expect(abortable.signal).toBe(sig2);

    abortable.abort();
    expect(sig2.aborted).toBe(true);
    expect(abortable.signal).toBeUndefined();
  });
});
