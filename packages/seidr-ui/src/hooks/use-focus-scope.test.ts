import { createComponent, createRef, createValue, mount, Show } from "@fimbul-works/seidr";
import { $button, $div, $input } from "@fimbul-works/seidr/html";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AUTOFOCUS_ON_UNMOUNT_EVENT, useFocusScope } from "./use-focus-scope.js";

describe("useFocusScope", () => {
  let container: HTMLDivElement;

  beforeEach(() => {
    container = document.createElement("div");
    document.body.appendChild(container);
  });

  afterEach(() => {
    container.remove();
  });

  it("autofocuses the first tabbable element on mount", async () => {
    const scopeRef = createRef<HTMLDivElement>();

    const Comp = createComponent(() => {
      useFocusScope(scopeRef);
      return $div({ ref: scopeRef }, [
        $div({}, "Not focusable"),
        $button({ id: "first-btn" }, "First"),
        $button({ id: "second-btn" }, "Second"),
      ]);
    });

    const unmount = mount(Comp, container);

    await new Promise((resolve) => setTimeout(resolve, 10));

    const firstBtn = container.querySelector("#first-btn") as HTMLElement;
    expect(document.activeElement).toBe(firstBtn);

    unmount();
  });

  it("can prevent mount autofocus via onMountAutoFocus", async () => {
    const scopeRef = createRef<HTMLDivElement>();
    const onMountAutoFocus = vi.fn((e: Event) => e.preventDefault());

    const Comp = createComponent(() => {
      useFocusScope(scopeRef, { onMountAutoFocus });
      return $div({ ref: scopeRef }, [$button({ id: "btn" }, "Button")]);
    });

    const unmount = mount(Comp, container);

    await new Promise((resolve) => setTimeout(resolve, 10));

    expect(onMountAutoFocus).toHaveBeenCalledTimes(1);
    expect(document.activeElement).not.toBe(container.querySelector("#btn"));

    unmount();
  });

  it("injects focus sentinels when trapFocus is true", () => {
    const scopeRef = createRef<HTMLDivElement>();

    const Comp = createComponent(() => {
      useFocusScope(scopeRef, { trapFocus: true });
      return $div({ ref: scopeRef }, [$button({ id: "btn" }, "Button")]);
    });

    const unmount = mount(Comp, container);

    const sentinels = container.querySelectorAll("[data-focus-trap]");
    expect(sentinels.length).toBe(2);

    unmount();

    // Sentinels removed on unmount
    expect(container.querySelectorAll("[data-focus-trap]").length).toBe(0);
  });

  it("restores focus to previously focused element on unmount", async () => {
    const outsideBtn = document.createElement("button");
    outsideBtn.id = "outside-btn";
    container.appendChild(outsideBtn);
    outsideBtn.focus();
    expect(document.activeElement).toBe(outsideBtn);

    const scopeRef = createRef<HTMLDivElement>();

    const Comp = createComponent(() => {
      useFocusScope(scopeRef);
      return $div({ ref: scopeRef }, [$input({ id: "inner-input" })]);
    });

    const unmount = mount(Comp, container);

    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(document.activeElement).toBe(container.querySelector("#inner-input"));

    unmount();

    expect(document.activeElement).toBe(outsideBtn);
  });

  it("fires unmount autofocus, restores focus, and cancels pending mount autofocus when Show closes", async () => {
    const outsideBtn = document.createElement("button");
    outsideBtn.id = "outside-btn";
    container.appendChild(outsideBtn);
    outsideBtn.focus();

    const isOpen = createValue(true);
    const onUnmountAutoFocus = vi.fn();
    const scopeRef = createRef<HTMLDivElement>();

    const Comp = createComponent(() => {
      useFocusScope(scopeRef, { trapFocus: true, onUnmountAutoFocus });
      return $div({}, [Show(isOpen, () => $div({ ref: scopeRef, id: "dialog" }, [$input({ id: "inner-input" })]))]);
    });

    const unmount = mount(Comp, container);
    const dialog = container.querySelector("#dialog")!;
    const unmountEvents: Event[] = [];
    dialog.addEventListener(AUTOFOCUS_ON_UNMOUNT_EVENT, (e) => unmountEvents.push(e));

    // Close immediately before mount autofocus timeout fires
    isOpen(false);
    expect(onUnmountAutoFocus).toHaveBeenCalledTimes(1);
    expect(unmountEvents.length).toBe(1);
    expect(document.activeElement).toBe(outsideBtn);

    // Wait past setTimeout(0) to ensure mount autofocus was cleared and didn't steal focus
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(document.activeElement).toBe(outsideBtn);

    // Parent unmount should not double-fire unmount autofocus
    unmount();
    expect(onUnmountAutoFocus).toHaveBeenCalledTimes(1);
  });

  it("detaches sentinels when trapFocus toggles from true to false", () => {
    const scopeRef = createRef<HTMLDivElement>();
    const trapFocus = createValue(true);

    const Comp = createComponent(() => {
      useFocusScope(scopeRef, { trapFocus });
      return $div({ ref: scopeRef }, [$button({ id: "btn" }, "Button")]);
    });

    const unmount = mount(Comp, container);
    expect(container.querySelectorAll("[data-focus-trap]").length).toBe(2);

    trapFocus(false);
    expect(container.querySelectorAll("[data-focus-trap]").length).toBe(0);

    trapFocus(true);
    expect(container.querySelectorAll("[data-focus-trap]").length).toBe(2);

    unmount();
  });

  it("pauses and resumes sentinels across stacked focus scopes", () => {
    const outerRef = createRef<HTMLDivElement>();
    const innerRef = createRef<HTMLDivElement>();
    const showInner = createValue(false);

    const Comp = createComponent(() => {
      useFocusScope(outerRef, { trapFocus: true });
      return $div({}, [
        $div({ ref: outerRef, id: "outer" }, [$button({}, "Outer")]),
        Show(showInner, () => {
          const Inner = createComponent(() => {
            useFocusScope(innerRef, { trapFocus: true });
            return $div({ ref: innerRef, id: "inner" }, [$button({}, "Inner")]);
          });
          return Inner();
        }),
      ]);
    });

    const unmount = mount(Comp, container);
    const outer = container.querySelector("#outer")!;
    expect(outer.querySelectorAll("[data-focus-trap]").length).toBe(2);

    showInner(true);
    const inner = container.querySelector("#inner")!;
    expect(outer.querySelectorAll("[data-focus-trap]").length).toBe(0);
    expect(inner.querySelectorAll("[data-focus-trap]").length).toBe(2);

    showInner(false);
    expect(outer.querySelectorAll("[data-focus-trap]").length).toBe(2);

    unmount();
  });
});
