import { afterEach, describe, expect, it } from "vitest";
import type { InternalFieldStore } from "../types.js";
import { focusFieldStore } from "./focus-field-store.js";

describe("focusFieldStore", () => {
  let root: HTMLElement | null = null;

  afterEach(() => {
    root?.remove();
    root = null;
  });

  it("focuses the first focusable attached element on a field store", () => {
    root = document.createElement("div");
    document.body.appendChild(root);

    const emptyStore = { elements: [] } as unknown as InternalFieldStore<unknown>;
    expect(focusFieldStore(emptyStore)).toBe(false);

    const disabled = document.createElement("input");
    disabled.disabled = true;
    const active = document.createElement("input");
    root.append(disabled, active);

    const fieldStore = { elements: [disabled, active] } as unknown as InternalFieldStore<unknown>;
    expect(focusFieldStore(fieldStore)).toBe(true);
    expect(document.activeElement).toBe(active);
  });
});
