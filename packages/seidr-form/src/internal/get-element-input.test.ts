import { describe, expect, it } from "vitest";
import { getElementInput } from "./get-element-input.js";

describe("getElementInput", () => {
  it("extracts values from text, checkbox, radio, file, and select elements", () => {
    const text = document.createElement("input");
    text.value = "hello";
    expect(getElementInput(text, "")).toBe("hello");

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = true;
    expect(getElementInput(checkbox, false)).toBe(true);

    const radio = document.createElement("input");
    radio.type = "radio";
    radio.value = "pro";
    radio.checked = false;
    expect(getElementInput(radio, "starter")).toBe("starter");
    radio.checked = true;
    expect(getElementInput(radio, "starter")).toBe("pro");

    const select = document.createElement("select");
    select.multiple = true;
    const o1 = new Option("A", "a", false, true);
    const o2 = new Option("B", "b", false, false);
    const o3 = new Option("C", "c", false, true);
    o3.disabled = true;
    select.append(o1, o2, o3);
    expect(getElementInput(select, [])).toEqual(["a"]);

    const fileInput = document.createElement("input");
    fileInput.type = "file";
    expect(getElementInput(fileInput, undefined)).toBeUndefined();
    fileInput.multiple = true;
    expect(getElementInput(fileInput, [])).toEqual([]);
  });
});
