import { createComponent, mount } from "@fimbul-works/seidr";
import { describeDualMode } from "@fimbul-works/seidr/testing";
import { afterEach, expect, it } from "vitest";
import { Badge } from "./badge.js";

describeDualMode("Badge", ({ getDocument }) => {
  let container: HTMLElement;
  let unmount: () => void;

  afterEach(() => {
    unmount?.();
    container?.remove();
  });

  const setup = (factory: () => HTMLElement) => {
    container = getDocument().createElement("div");
    getDocument().body.appendChild(container);
    unmount = mount(createComponent(factory), container);
    return container.firstElementChild as HTMLElement;
  };

  it("renders a span with data-component='Badge' and no default role", () => {
    const el = setup(() => Badge("New"));
    expect(el.tagName.toLowerCase()).toBe("span");
    expect(el.getAttribute("data-component")).toBe("Badge");
    expect(el.hasAttribute("role")).toBe(false);
    expect(el.textContent).toBe("New");
  });

  it("forwards explicit role when provided", () => {
    const el = setup(() => Badge({ role: "status" }, "Online"));
    expect(el.getAttribute("role")).toBe("status");
  });

  it("resolves aria-label from aria-label, ariaLabel, and textValue without duplication", () => {
    const fromTextValue = setup(() => Badge({ textValue: "3 notifications" }, "3"));
    expect(fromTextValue.getAttribute("aria-label")).toBe("3 notifications");

    const fromKebab = setup(() => Badge({ "aria-label": "5 alerts", textValue: "ignored" }, "5"));
    expect(fromKebab.getAttribute("aria-label")).toBe("5 alerts");
  });
});
