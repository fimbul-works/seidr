import { createComponent, createValue, mount } from "@fimbul-works/seidr";
import { describeDualMode } from "@fimbul-works/seidr/testing";
import { afterEach, expect, it, vi } from "vitest";
import { Skeleton } from "./skeleton.js";

describeDualMode("Skeleton", ({ getDocument }) => {
  let container: HTMLElement;
  let unmount: () => void;

  afterEach(() => {
    unmount?.();
    container?.remove();
    vi.restoreAllMocks();
  });

  const setup = (factory: () => HTMLElement) => {
    container = getDocument().createElement("div");
    getDocument().body.appendChild(container);
    unmount = mount(createComponent(factory), container);
    return container.firstElementChild as HTMLElement;
  };

  it("keeps static props static without allocating observables", () => {
    const errorSpy = vi.spyOn(console, "error");
    const el = Skeleton({ width: 120, height: 24, radius: 6, visible: true, animate: false });

    expect(errorSpy).not.toHaveBeenCalled();
    expect(el.getAttribute("role")).toBe("group");
    expect(el.getAttribute("data-component")).toBe("Skeleton");
    expect(el.getAttribute("aria-busy")).toBe("true");
    expect(el.getAttribute("data-visible")).toBe("");
    expect(el.hasAttribute("data-animate")).toBe(false);
    expect(el.style.width).toBe("120px");
    expect(el.style.height).toBe("24px");
    expect(el.style.borderRadius).toBe("6px");
  });

  it("updates width and height reactively when circle=true and height changes", () => {
    const height = createValue<number | string>(48);
    const el = setup(() => Skeleton({ circle: true, height }));

    expect(el.style.width).toBe("48px");
    expect(el.style.height).toBe("48px");
    expect(el.style.borderRadius).toBe("100%");

    height(64);
    expect(el.style.width).toBe("64px");
    expect(el.style.height).toBe("64px");
  });

  it("supports aria-busy override without duplicate attributes", () => {
    const el = setup(() => Skeleton({ visible: true, "aria-busy": "false" }));
    expect(el.getAttribute("aria-busy")).toBe("false");
  });
});
