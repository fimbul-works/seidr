import { createComponent, mount } from "@fimbul-works/seidr";
import { describeDualMode } from "@fimbul-works/seidr/testing";
import { afterEach, expect, it } from "vitest";
import { Alert } from "./alert.js";

describeDualMode("Alert", ({ getDocument }) => {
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

  it("renders a div with role='alert' and data-component='Alert' by default", () => {
    const el = setup(() => Alert("System notice"));
    expect(el.tagName.toLowerCase()).toBe("div");
    expect(el.getAttribute("role")).toBe("alert");
    expect(el.getAttribute("data-component")).toBe("Alert");
    expect(el.textContent).toBe("System notice");
  });

  it("supports custom tag and role", () => {
    const el = setup(() => Alert({ as: "section", role: "alertdialog" }, "Important"));
    expect(el.tagName.toLowerCase()).toBe("section");
    expect(el.getAttribute("role")).toBe("alertdialog");
    expect(el.textContent).toBe("Important");
  });
});
