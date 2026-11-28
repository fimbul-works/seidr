import { createComponent, createValue, mount } from "@fimbul-works/seidr";
import { describeDualMode } from "@fimbul-works/seidr/testing";
import { afterEach, expect, it } from "vitest";
import { type Orientation, Separator } from "./separator.js";

describeDualMode("Separator", ({ getDocument }) => {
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

  it("renders native <hr> with data-orientation='horizontal' and no explicit role", () => {
    const el = setup(() => Separator());
    expect(el.tagName.toLowerCase()).toBe("hr");
    expect(el.getAttribute("data-component")).toBe("Separator");
    expect(el.getAttribute("data-orientation")).toBe("horizontal");
    expect(el.hasAttribute("role")).toBe(false);
    expect(el.hasAttribute("aria-orientation")).toBe(false);
  });

  it("defaults role='separator' for non-hr elements", () => {
    const el = setup(() => Separator({ as: "div", orientation: "vertical" }));
    expect(el.tagName.toLowerCase()).toBe("div");
    expect(el.getAttribute("role")).toBe("separator");
    expect(el.getAttribute("aria-orientation")).toBe("vertical");
    expect(el.getAttribute("data-orientation")).toBe("vertical");
  });

  it("reactively updates aria-orientation and data-orientation when orientation changes", () => {
    const orientation = createValue<Orientation>("horizontal");
    const el = setup(() => Separator({ as: "div", orientation }));

    expect(el.getAttribute("data-orientation")).toBe("horizontal");
    expect(el.hasAttribute("aria-orientation")).toBe(false);

    orientation("vertical");
    expect(el.getAttribute("data-orientation")).toBe("vertical");
    expect(el.getAttribute("aria-orientation")).toBe("vertical");

    orientation("horizontal");
    expect(el.getAttribute("data-orientation")).toBe("horizontal");
    expect(el.hasAttribute("aria-orientation")).toBe(false);
  });
});
