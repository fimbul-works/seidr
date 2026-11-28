import { createComponent, createValue, mount } from "@fimbul-works/seidr";
import { afterEach, describe, expect, it, vi } from "vitest";
import { usePreventScroll } from "./use-prevent-scroll.js";

describe("usePreventScroll", () => {
  afterEach(() => {
    document.body.style.overflow = "";
    document.body.style.paddingRight = "";
    vi.restoreAllMocks();
  });

  it("locks body overflow to hidden when active and restores on unmount", () => {
    document.body.style.overflow = "visible";

    const Comp = createComponent(() => {
      usePreventScroll();
      return document.createElement("div");
    });

    const unmount = mount(Comp, document.body);
    expect(document.body.style.overflow).toBe("hidden");

    unmount();
    expect(document.body.style.overflow).toBe("visible");
  });

  it("handles reactive isDisabled value", () => {
    document.body.style.overflow = "auto";
    const isDisabled = createValue(true);

    const Comp = createComponent(() => {
      usePreventScroll({ isDisabled });
      return document.createElement("div");
    });

    const unmount = mount(Comp, document.body);
    expect(document.body.style.overflow).toBe("auto");

    isDisabled(false);
    expect(document.body.style.overflow).toBe("hidden");

    isDisabled(true);
    expect(document.body.style.overflow).toBe("auto");

    unmount();
  });

  it("preserves existing computed padding-right when adding scrollbar width", () => {
    document.body.style.paddingRight = "16px";
    vi.spyOn(window, "innerWidth", "get").mockReturnValue(1020);
    vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(1005);

    const Comp = createComponent(() => {
      usePreventScroll();
      return document.createElement("div");
    });

    const unmount = mount(Comp, document.body);
    expect(document.body.style.paddingRight).toBe("31px");

    unmount();
    expect(document.body.style.paddingRight).toBe("16px");
  });
});
