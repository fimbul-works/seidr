import { createComponent, createValue, mount, type SeidrChild } from "@fimbul-works/seidr";
import { describeDualMode } from "@fimbul-works/seidr/testing";
import { axe } from "vi-axe";
import { afterEach, expect, it, vi } from "vitest";
import { createTabs, Tabs, type TabsItemDescriptor } from "./index.js";

describeDualMode("Tabs", ({ getDocument, isSSR }) => {
  let target: HTMLElement;
  let unmount: () => void;

  afterEach(() => {
    unmount?.();
    target?.remove();
  });

  const setup = (factory: () => SeidrChild) => {
    target = getDocument().createElement("div");
    getDocument().body.appendChild(target);
    const App = createComponent(factory);
    unmount = mount(App, target);
    return target;
  };

  it("should render default structure, roles, and semantic data attributes", () => {
    const root = setup(() => {
      const tabs = createTabs({ id: "test-tabs" });
      return tabs.Root({}, [
        tabs.List({}, [
          tabs.Trigger({ value: "tab1" }, "Tab 1"),
          tabs.Trigger({ value: "tab2" }, "Tab 2"),
          tabs.Indicator({}),
        ]),
        tabs.Content({ value: "tab1" }, "Content 1"),
        tabs.Content({ value: "tab2" }, "Content 2"),
      ]);
    });

    const rootEl = root.querySelector("#test-tabs") as HTMLElement;
    const listEl = root.querySelector("[role='tablist']") as HTMLElement;
    const triggers = root.querySelectorAll("[role='tab']");
    const indicator = root.querySelector("[role='presentation']");
    const content1 = root.querySelector("#test-tabs-content-tab1");

    expect(rootEl).not.toBeNull();
    expect(listEl).not.toBeNull();
    expect(triggers.length).toBe(2);
    expect(indicator).not.toBeNull();
    expect(content1).not.toBeNull();

    // Semantic dataComponent and dataPart annotations
    expect(rootEl.getAttribute("data-component")).toBe("Tabs");
    expect(rootEl.getAttribute("data-part")).toBe("Root");
    expect(listEl.getAttribute("data-component")).toBe("Tabs");
    expect(listEl.getAttribute("data-part")).toBe("List");
    expect(triggers[0]?.getAttribute("data-component")).toBe("Tabs");
    expect(triggers[0]?.getAttribute("data-part")).toBe("Trigger");
    expect(indicator?.getAttribute("data-component")).toBe("Tabs");
    expect(indicator?.getAttribute("data-part")).toBe("Indicator");
    expect(content1?.getAttribute("data-component")).toBe("Tabs");
    expect(content1?.getAttribute("data-part")).toBe("Content");

    // WAI-ARIA and orientation
    expect(listEl.getAttribute("aria-orientation")).toBe("horizontal");
    expect(rootEl.getAttribute("data-orientation")).toBe("horizontal");
    expect(triggers[0]?.getAttribute("aria-selected")).toBe("true");
    expect(triggers[1]?.getAttribute("aria-selected")).toBe("false");
    expect(triggers[0]?.getAttribute("aria-controls")).toBe("test-tabs-content-tab1");
    expect(content1?.getAttribute("aria-labelledby")).toBe("test-tabs-trigger-tab1");
  });

  it("should support default initial selection", () => {
    const root = setup(() => {
      const tabs = createTabs({ id: "my-tabs", defaultValue: "profile" });
      return tabs.Root({}, [
        tabs.List({}, [tabs.Trigger({ value: "account" }, "Account"), tabs.Trigger({ value: "profile" }, "Profile")]),
        tabs.Content({ value: "account" }, "Account settings"),
        tabs.Content({ value: "profile" }, "Profile details"),
      ]);
    });

    const accountTrigger = root.querySelector("#my-tabs-trigger-account");
    const profileTrigger = root.querySelector("#my-tabs-trigger-profile");
    const profileContent = root.querySelector("#my-tabs-content-profile");
    const accountContent = root.querySelector("#my-tabs-content-account");

    expect(profileTrigger?.getAttribute("aria-selected")).toBe("true");
    expect(accountTrigger?.getAttribute("aria-selected")).toBe("false");
    expect(profileContent).not.toBeNull();
    expect(accountContent).toBeNull();
  });

  it("should switch tabs on trigger click", () => {
    const root = setup(() => {
      const tabs = createTabs({ id: "click-tabs" });
      return tabs.Root({}, [
        tabs.List({}, [tabs.Trigger({ value: "tab1" }, "Tab 1"), tabs.Trigger({ value: "tab2" }, "Tab 2")]),
        tabs.Content({ value: "tab1" }, "Content 1"),
        tabs.Content({ value: "tab2" }, "Content 2"),
      ]);
    });

    const trigger1 = root.querySelector("#click-tabs-trigger-tab1") as HTMLButtonElement;
    const trigger2 = root.querySelector("#click-tabs-trigger-tab2") as HTMLButtonElement;

    expect(trigger1.getAttribute("aria-selected")).toBe("true");
    expect(root.querySelector("#click-tabs-content-tab1")).not.toBeNull();
    expect(root.querySelector("#click-tabs-content-tab2")).toBeNull();

    if (!isSSR) {
      trigger2.click();

      expect(trigger1.getAttribute("aria-selected")).toBe("false");
      expect(trigger2.getAttribute("aria-selected")).toBe("true");
      expect(root.querySelector("#click-tabs-content-tab1")).toBeNull();
      expect(root.querySelector("#click-tabs-content-tab2")).not.toBeNull();
    }
  });

  it("should support keepMounted on content panels", () => {
    const root = setup(() => {
      const tabs = createTabs({ id: "fm-tabs", defaultValue: "tab1" });
      return tabs.Root({}, [
        tabs.List({}, [tabs.Trigger({ value: "tab1" }, "Tab 1"), tabs.Trigger({ value: "tab2" }, "Tab 2")]),
        tabs.Content({ value: "tab1", keepMounted: createValue(true) }, "Content 1"),
        tabs.Content({ value: "tab2", keepMounted: createValue(true) }, "Content 2"),
      ]);
    });

    const content1 = root.querySelector("#fm-tabs-content-tab1") as HTMLElement;
    const content2 = root.querySelector("#fm-tabs-content-tab2") as HTMLElement;

    expect(content1).not.toBeNull();
    expect(content2).not.toBeNull();

    expect(content1.hasAttribute("hidden")).toBe(false);
    expect(content2.hasAttribute("hidden")).toBe(true);

    if (!isSSR) {
      const trigger2 = root.querySelector("#fm-tabs-trigger-tab2") as HTMLButtonElement;
      trigger2.click();

      expect(content1.hasAttribute("hidden")).toBe(true);
      expect(content2.hasAttribute("hidden")).toBe(false);
    }
  });

  it("should support vertical orientation", () => {
    const root = setup(() => {
      const tabs = createTabs({ id: "vert-tabs", orientation: "vertical" });
      return tabs.Root({}, [
        tabs.List({}, [tabs.Trigger({ value: "v1" }, "V 1"), tabs.Trigger({ value: "v2" }, "V 2")]),
        tabs.Content({ value: "v1" }, "Content V1"),
      ]);
    });

    const rootEl = root.querySelector("#vert-tabs");
    const listEl = root.querySelector("[role='tablist']");

    expect(rootEl?.getAttribute("data-orientation")).toBe("vertical");
    expect(listEl?.getAttribute("aria-orientation")).toBe("vertical");
  });

  it("should prevent selection on disabled tabs", () => {
    const root = setup(() => {
      const tabs = createTabs({ id: "dis-tabs" });
      return tabs.Root({}, [
        tabs.List({}, [
          tabs.Trigger({ value: "tab1" }, "Tab 1"),
          tabs.Trigger({ value: "tab2", disabled: true }, "Tab 2"),
        ]),
        tabs.Content({ value: "tab1" }, "Content 1"),
        tabs.Content({ value: "tab2" }, "Content 2"),
      ]);
    });

    const trigger2 = root.querySelector("#dis-tabs-trigger-tab2") as HTMLButtonElement;

    expect(trigger2.getAttribute("aria-disabled")).toBe("true");
    expect(trigger2.hasAttribute("disabled")).toBe(true);
    expect(trigger2.hasAttribute("data-disabled")).toBe(true);

    if (!isSSR) {
      trigger2.click();
      expect(trigger2.getAttribute("aria-selected")).toBe("false");
      expect(root.querySelector("#dis-tabs-content-tab2")).toBeNull();
    }
  });

  it("should handle roving tabindex and arrow keys in automatic mode", () => {
    const root = setup(() => {
      const tabs = createTabs({ id: "nav-tabs" });
      return tabs.Root({}, [
        tabs.List({}, [
          tabs.Trigger({ value: "tab1" }, "Tab 1"),
          tabs.Trigger({ value: "tab2" }, "Tab 2"),
          tabs.Trigger({ value: "tab3" }, "Tab 3"),
        ]),
        tabs.Content({ value: "tab1" }, "Content 1"),
        tabs.Content({ value: "tab2" }, "Content 2"),
        tabs.Content({ value: "tab3" }, "Content 3"),
      ]);
    });

    const trigger1 = root.querySelector("#nav-tabs-trigger-tab1") as HTMLButtonElement;
    const trigger2 = root.querySelector("#nav-tabs-trigger-tab2") as HTMLButtonElement;
    const trigger3 = root.querySelector("#nav-tabs-trigger-tab3") as HTMLButtonElement;

    expect(String(trigger1.getAttribute("tabindex"))).toBe("0");
    expect(String(trigger2.getAttribute("tabindex"))).toBe("-1");
    expect(String(trigger3.getAttribute("tabindex"))).toBe("-1");

    if (!isSSR) {
      // ArrowRight from tab1 -> tab2
      trigger1.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));

      expect(trigger2.getAttribute("aria-selected")).toBe("true");
      expect(trigger2.getAttribute("tabindex")).toBe("0");
      expect(trigger1.getAttribute("tabindex")).toBe("-1");

      // End key -> tab3
      trigger2.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
      expect(trigger3.getAttribute("aria-selected")).toBe("true");

      // ArrowRight from tab3 wraps to tab1
      trigger3.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
      expect(trigger1.getAttribute("aria-selected")).toBe("true");

      // Home key -> tab1
      trigger1.dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true }));
      expect(trigger1.getAttribute("aria-selected")).toBe("true");
    }
  });

  it("should handle manual activation mode", () => {
    const root = setup(() => {
      const tabs = createTabs({ id: "manual-tabs", activationMode: "manual" });
      return tabs.Root({}, [
        tabs.List({}, [tabs.Trigger({ value: "tab1" }, "Tab 1"), tabs.Trigger({ value: "tab2" }, "Tab 2")]),
        tabs.Content({ value: "tab1" }, "Content 1"),
        tabs.Content({ value: "tab2" }, "Content 2"),
      ]);
    });

    const trigger1 = root.querySelector("#manual-tabs-trigger-tab1") as HTMLButtonElement;
    const trigger2 = root.querySelector("#manual-tabs-trigger-tab2") as HTMLButtonElement;

    if (!isSSR) {
      // In manual mode, ArrowRight changes focus but NOT selected tab
      trigger1.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));

      expect(trigger1.getAttribute("aria-selected")).toBe("true");
      expect(trigger2.getAttribute("aria-selected")).toBe("false");
      expect(trigger2.getAttribute("tabindex")).toBe("0");

      // Pressing Enter activates tab2
      trigger2.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));

      expect(trigger1.getAttribute("aria-selected")).toBe("false");
      expect(trigger2.getAttribute("aria-selected")).toBe("true");
      expect(root.querySelector("#manual-tabs-content-tab2")).not.toBeNull();
    }
  });

  it("should support all-in-one Tabs component with items and indicator", () => {
    const root = setup(() =>
      Tabs({
        id: "aio-tabs",
        defaultValue: "music",
        indicator: true,
        items: [
          { value: "music", trigger: "Music", content: "Music Content" },
          { value: "podcasts", trigger: "Podcasts", content: "Podcasts Content" },
          { value: "live", trigger: "Live", content: "Live Content", disabled: true },
        ],
      }),
    );

    const rootEl = root.querySelector("#aio-tabs");
    const listEl = root.querySelector("[role='tablist']");
    const triggers = root.querySelectorAll("[role='tab']");
    const indicator = root.querySelector("[data-part='Indicator']");
    const content = root.querySelector("#aio-tabs-content-music");

    expect(rootEl).not.toBeNull();
    expect(listEl).not.toBeNull();
    expect(triggers.length).toBe(3);
    expect(indicator).not.toBeNull();
    expect(content?.textContent).toBe("Music Content");

    expect(triggers[0]?.getAttribute("aria-selected")).toBe("true");
    expect(triggers[2]?.hasAttribute("disabled")).toBe(true);
  });

  it("should pass axe accessibility checks", async () => {
    if (isSSR) return; // Axe requires full DOM

    const root = setup(() =>
      Tabs({
        id: "axe-tabs",
        items: [
          { value: "first", trigger: "First Tab", content: "First Panel" },
          { value: "second", trigger: "Second Tab", content: "Second Panel" },
        ],
      }),
    );

    expect(await axe(root)).toHaveNoViolations();
  });

  it("does not fire onChange on initial mount and updates selectedTabElement on controlled changes", () => {
    const controlled = createValue("tab1", { id: "tabs-ctrl" });
    const onChange = vi.fn();
    let selectedEl: (() => HTMLElement | null) | undefined;

    const root = setup(() => {
      const tabs = createTabs({ id: "ctrl-tabs", value: controlled, onChange });
      selectedEl = tabs.selectedTabElement;
      return tabs.Root({}, [
        tabs.List({}, [tabs.Trigger({ value: "tab1" }, "Tab 1"), tabs.Trigger({ value: "tab2" }, "Tab 2")]),
        tabs.Content({ value: "tab1" }, "Content 1"),
        tabs.Content({ value: "tab2" }, "Content 2"),
      ]);
    });

    expect(onChange).not.toHaveBeenCalled();

    if (isSSR) return;

    const trigger1 = root.querySelector("#ctrl-tabs-trigger-tab1");
    const trigger2 = root.querySelector("#ctrl-tabs-trigger-tab2");
    expect(selectedEl?.()).toBe(trigger1);

    controlled("tab2");
    expect(selectedEl?.()).toBe(trigger2);
    expect(trigger2?.getAttribute("aria-selected")).toBe("true");
  });

  it("supports reactive items List and activates first selectable tab when active tab is removed", () => {
    const onChange = vi.fn();
    const itemsVal = createValue<TabsItemDescriptor[]>(
      [
        { value: "a", trigger: "A", content: "Panel A" },
        { value: "b", trigger: "B", content: "Panel B" },
        { value: "c", trigger: "C", content: "Panel C" },
      ],
      { id: "tabs-dynamic-items" },
    );

    const root = setup(() => Tabs({ id: "dyn-tabs", defaultValue: "a", onChange, items: itemsVal }));

    if (isSSR) return;

    itemsVal((prev) => prev.filter((item) => item.value !== "a"));

    const triggerB = root.querySelector("#dyn-tabs-trigger-b");
    const triggerC = root.querySelector("#dyn-tabs-trigger-c");
    expect(root.querySelectorAll("[role='tab']").length).toBe(2);
    expect(triggerB?.getAttribute("aria-selected")).toBe("true");
    expect(triggerB?.getAttribute("tabindex")).toBe("0");
    expect(triggerC?.getAttribute("aria-selected")).toBe("false");
    expect(root.querySelector("#dyn-tabs-content-b")?.textContent).toBe("Panel B");
    expect(onChange).toHaveBeenCalledWith("b");
  });

  it("skips disabled tabs when falling back after removing the active tab", () => {
    const onChange = vi.fn();
    const itemsVal = createValue<TabsItemDescriptor[]>(
      [
        { value: "a", trigger: "A", content: "Panel A", disabled: true },
        { value: "b", trigger: "B", content: "Panel B" },
        { value: "c", trigger: "C", content: "Panel C" },
      ],
      { id: "tabs-dynamic-skip-disabled" },
    );

    const root = setup(() => Tabs({ id: "skip-tabs", defaultValue: "b", onChange, items: itemsVal }));

    if (isSSR) return;

    itemsVal((prev) => prev.filter((item) => item.value !== "b"));

    expect(root.querySelector("#skip-tabs-trigger-a")?.getAttribute("aria-selected")).toBe("false");
    expect(root.querySelector("#skip-tabs-trigger-c")?.getAttribute("aria-selected")).toBe("true");
    expect(root.querySelector("#skip-tabs-content-c")?.textContent).toBe("Panel C");
    expect(onChange).toHaveBeenCalledWith("c");
  });

  it("activates the first selectable tab in document order when active tab is removed after prepending", () => {
    const onChange = vi.fn();
    const itemsVal = createValue<TabsItemDescriptor[]>(
      [
        { value: "a", trigger: "A", content: "Panel A" },
        { value: "b", trigger: "B", content: "Panel B" },
      ],
      { id: "tabs-dynamic-prepend" },
    );

    const root = setup(() => Tabs({ id: "prepend-tabs", defaultValue: "a", onChange, items: itemsVal }));

    if (isSSR) return;

    itemsVal((prev) => [{ value: "pre", trigger: "Pre", content: "Panel Pre" }, ...prev]);
    itemsVal((prev) => prev.filter((item) => item.value !== "a"));

    expect(root.querySelector("#prepend-tabs-trigger-pre")?.getAttribute("aria-selected")).toBe("true");
    expect(root.querySelector("#prepend-tabs-content-pre")?.textContent).toBe("Panel Pre");
    expect(onChange).toHaveBeenCalledWith("pre");
  });

  it("notifies onChange without mutating caller Value in controlled mode when active tab is removed", () => {
    const controlled = createValue("a", { id: "tabs-dynamic-ctrl-val" });
    const onChange = vi.fn((next: string) => {
      controlled(next);
    });
    const onChangeReject = vi.fn();
    const itemsVal = createValue<TabsItemDescriptor[]>(
      [
        { value: "a", trigger: "A", content: "Panel A" },
        { value: "b", trigger: "B", content: "Panel B" },
      ],
      { id: "tabs-dynamic-ctrl-items" },
    );

    const root = setup(() => Tabs({ id: "dctrl-tabs", value: controlled, onChange: onChangeReject, items: itemsVal }));

    if (isSSR) return;

    itemsVal((prev) => prev.filter((item) => item.value !== "a"));
    // Caller Value is NOT directly mutated when onChange rejects/ignores it
    expect(controlled()).toBe("a");
    expect(onChangeReject).toHaveBeenCalledWith("b");
    expect(root.querySelector("#dctrl-tabs-trigger-b")?.getAttribute("aria-selected")).toBe("false");

    // Accepting parent updates selection and panel
    onChange("b");
    expect(controlled()).toBe("b");
    expect(root.querySelector("#dctrl-tabs-trigger-b")?.getAttribute("aria-selected")).toBe("true");
    expect(root.querySelector("#dctrl-tabs-content-b")?.textContent).toBe("Panel B");
  });

  it("auto-selects newly added tab after emptying and selects first tab in DOM order on full replacement", async () => {
    const onChange = vi.fn();
    const itemsVal = createValue<TabsItemDescriptor[]>([{ value: "d", trigger: "D", content: "Panel D" }], {
      id: "tabs-dynamic-empty",
    });

    const root = setup(() => Tabs({ id: "empty-tabs", defaultValue: "d", onChange, items: itemsVal }));

    if (isSSR) return;

    // 1. Remove all tabs, flush microtask, then add a new one (selects synchronously)
    itemsVal([]);
    expect(root.querySelectorAll("[role='tab']").length).toBe(0);
    expect(root.querySelector("[role='tabpanel']")).toBeNull();
    expect(onChange).not.toHaveBeenCalled();

    await Promise.resolve();

    itemsVal([{ value: "new", trigger: "New", content: "Panel New" }]);
    expect(root.querySelector("#empty-tabs-trigger-new")?.getAttribute("aria-selected")).toBe("true");
    expect(root.querySelector("#empty-tabs-content-new")?.textContent).toBe("Panel New");
    expect(onChange).toHaveBeenLastCalledWith("new");

    // 2. Replace all tabs at once ([new] -> [x, y, z]) — should pick "x" (DOM order), not "z"
    onChange.mockClear();
    itemsVal([
      { value: "x", trigger: "X", content: "Panel X" },
      { value: "y", trigger: "Y", content: "Panel Y" },
      { value: "z", trigger: "Z", content: "Panel Z" },
    ]);
    await Promise.resolve();

    expect(root.querySelector("#empty-tabs-trigger-x")?.getAttribute("aria-selected")).toBe("true");
    expect(root.querySelector("#empty-tabs-content-x")?.textContent).toBe("Panel X");
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith("x");
  });

  it("does not fire onChange when unmounting the entire Tabs component", () => {
    const onChange = vi.fn();
    const itemsVal = createValue<TabsItemDescriptor[]>(
      [
        { value: "a", trigger: "A", content: "Panel A" },
        { value: "b", trigger: "B", content: "Panel B" },
      ],
      { id: "tabs-unmount-items" },
    );

    setup(() => Tabs({ id: "unmount-tabs", defaultValue: "a", onChange, items: itemsVal }));

    if (isSSR) return;

    unmount();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("syncs custom id overrides between Trigger and Content and supports non-button triggers", () => {
    const root = setup(() => {
      const tabs = createTabs({ id: "custom-id-tabs", defaultValue: "one" });
      return tabs.Root({}, [
        tabs.List({}, [
          tabs.Trigger({ as: "div", value: "one", id: "my-trigger-one" }, "One"),
          tabs.Trigger({ as: "div", value: "two", disabled: true }, "Two"),
        ]),
        tabs.Content({ value: "one", id: "my-content-one" }, "Panel One"),
        tabs.Content({ value: "two" }, "Panel Two"),
      ]);
    });

    const trigger1 = root.querySelector("#my-trigger-one") as HTMLElement;
    const trigger2 = root.querySelector("[data-key='two']") as HTMLElement;
    const content1 = root.querySelector("#my-content-one") as HTMLElement;

    expect(trigger1.getAttribute("aria-controls")).toBe("my-content-one");
    expect(content1.getAttribute("aria-labelledby")).toBe("my-trigger-one");
    expect(trigger2.hasAttribute("disabled")).toBe(false);
    expect(trigger2.getAttribute("aria-disabled")).toBe("true");

    if (isSSR) return;

    trigger1.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    expect(trigger1.getAttribute("aria-selected")).toBe("true");
  });
});
