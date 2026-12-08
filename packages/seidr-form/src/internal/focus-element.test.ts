import { afterEach, describe, expect, it } from "vitest";
import { focusElement } from "./focus-element.js";

describe("focusElement", () => {
  let root: HTMLElement | null = null;

  afterEach(() => {
    root?.remove();
    root = null;
  });

  it("focuses direct controls, composite descendants, and ignores null/disabled elements", () => {
    expect(focusElement(null)).toBe(false);

    root = document.createElement("div");
    document.body.appendChild(root);

    const input = document.createElement("input");
    root.appendChild(input);
    expect(focusElement(input)).toBe(true);
    expect(document.activeElement).toBe(input);

    // Non-focusable wrapper focuses first focusable descendant
    const wrapper = document.createElement("div");
    const disabledBtn = document.createElement("button");
    disabledBtn.disabled = true;
    const innerInput = document.createElement("input");
    wrapper.append(disabledBtn, innerInput);
    root.appendChild(wrapper);

    expect(focusElement(wrapper)).toBe(true);
    expect(document.activeElement).toBe(innerInput);
  });
});
