import { describe, expect, it } from "vitest";
import { syncElementDom } from "./sync-element-dom.js";

describe("syncElementDom", () => {
  it("synchronizes input, textarea, checkbox, radio, and select DOM properties", async () => {
    const text = document.createElement("input");
    syncElementDom(text, "Ada");
    expect(text.value).toBe("Ada");
    syncElementDom(text, undefined);
    expect(text.value).toBe("");

    const textarea = document.createElement("textarea");
    syncElementDom(textarea, "Bio");
    expect(textarea.value).toBe("Bio");

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    syncElementDom(checkbox, true);
    expect(checkbox.checked).toBe(true);
    syncElementDom(checkbox, false);
    expect(checkbox.checked).toBe(false);

    const radio = document.createElement("input");
    radio.type = "radio";
    radio.value = "pro";
    syncElementDom(radio, "pro");
    expect(radio.checked).toBe(true);
    syncElementDom(radio, "free");
    expect(radio.checked).toBe(false);

    const select = document.createElement("select");
    select.append(new Option("One", "one"), new Option("Two", "two"));
    syncElementDom(select, "two");
    await Promise.resolve();
    expect(select.value).toBe("two");

    const multi = document.createElement("select");
    multi.multiple = true;
    multi.append(new Option("A", "a"), new Option("B", "b"));
    syncElementDom(multi, ["b"]);
    expect(multi.options[0]?.selected).toBe(false);
    expect(multi.options[1]?.selected).toBe(true);
  });
});
