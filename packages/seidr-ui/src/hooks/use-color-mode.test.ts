import { createComponent, mount } from "@fimbul-works/seidr";
import { $div } from "@fimbul-works/seidr/html";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useColorMode } from "./use-color-mode.js";

describe("useColorMode", () => {
  beforeEach(() => {
    document.documentElement.className = "";
    document.documentElement.removeAttribute("data-theme");
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("initializes with system or provided initialValue", () => {
    const { mode, resolvedMode } = useColorMode({ initialValue: "light", storageKey: null });

    expect(mode()).toBe("light");
    expect(resolvedMode()).toBe("light");
    expect(document.documentElement.classList.contains("light")).toBe(true);
  });

  it("updates mode and applies class to documentElement", () => {
    const { mode, resolvedMode } = useColorMode({ initialValue: "light", storageKey: null });

    mode("dark");
    expect(mode()).toBe("dark");
    expect(resolvedMode()).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.classList.contains("light")).toBe(false);

    mode("light");
    expect(mode()).toBe("light");
    expect(resolvedMode()).toBe("light");
    expect(document.documentElement.classList.contains("light")).toBe(true);
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });

  it("supports custom attribute", () => {
    const { mode } = useColorMode({
      initialValue: "dark",
      attribute: "data-theme",
      storageKey: null,
    });

    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");

    mode("light");
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
  });

  it("persists to localStorage when storageKey is set", () => {
    const { mode } = useColorMode({
      initialValue: "light",
      storageKey: "test-color-mode",
    });

    mode("dark");
    expect(window.localStorage.getItem("test-color-mode")).toBe("dark");
  });

  it("disables localStorage when storageKey is null", () => {
    window.localStorage.setItem("null", "dark");
    const { mode } = useColorMode({
      initialValue: "light",
      storageKey: null,
    });

    expect(mode()).toBe("light");
    mode("dark");
    expect(window.localStorage.getItem("null")).toBe("dark");
    expect(window.localStorage.length).toBe(1);
  });

  it("updates resolvedMode reactively when OS theme changes in system mode", () => {
    let changeHandler: ((event: MediaQueryListEvent) => void) | undefined;
    const matchMediaMock = vi.fn().mockImplementation(() => ({
      matches: false,
      media: "(prefers-color-scheme: dark)",
      addEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => {
        changeHandler = listener;
      },
      removeEventListener: vi.fn(),
    }));
    vi.stubGlobal("matchMedia", matchMediaMock);

    let resolved!: ReturnType<typeof useColorMode>["resolvedMode"];
    const Comp = createComponent(() => {
      const result = useColorMode({ initialValue: "system", storageKey: null });
      resolved = result.resolvedMode;
      return $div();
    });

    const container = document.createElement("div");
    const unmount = mount(Comp, container);

    expect(resolved()).toBe("light");
    expect(document.documentElement.classList.contains("light")).toBe(true);

    changeHandler?.({ matches: true } as MediaQueryListEvent);
    expect(resolved()).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);

    unmount();
  });
});
