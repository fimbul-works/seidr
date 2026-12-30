import { $, createComponent, createRef, createValue, mount, type SeidrChild } from "@fimbul-works/seidr";
import { describeDualMode } from "@fimbul-works/seidr/testing";
import { axe } from "vi-axe";
import { afterEach, expect, it, vi } from "vitest";
import { flattenNodes, isCollectionSection } from "../utils/collection.js";
import { createOverlayPortal } from "../utils/portal.js";
import { createListbox, Listbox, type ListboxNode } from "./index.js";

describeDualMode("Listbox", ({ getDocument, isSSR }) => {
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
    const root = setup(() =>
      Listbox({
        id: "test-listbox",
        items: [
          { value: "react", label: "React" },
          { value: "solid", label: "Solid" },
          { value: "seidr", label: "Seidr" },
        ],
        defaultValue: "seidr",
      }),
    );

    const listboxEl = root.querySelector("[role='listbox']") as HTMLElement;
    const items = Array.from(root.querySelectorAll("[role='option']")) as HTMLElement[];

    expect(listboxEl).not.toBeNull();
    expect(listboxEl.getAttribute("data-component")).toBe("Listbox");
    expect(listboxEl.getAttribute("data-part")).toBe("Root");
    expect(listboxEl.getAttribute("data-orientation")).toBe("vertical");
    expect(listboxEl.getAttribute("aria-orientation")).toBe("vertical");

    expect(items.length).toBe(3);

    expect(items[0]?.getAttribute("data-component")).toBe("Listbox");
    expect(items[0]?.getAttribute("data-part")).toBe("Item");
    expect(items[0]?.getAttribute("data-key")).toBe("react");
    expect(items[0]?.getAttribute("aria-selected")).toBe("false");
    expect(items[0]?.getAttribute("aria-disabled")).toBe("false");
    expect(items[0]?.hasAttribute("data-selected")).toBe(false);

    expect(items[2]?.getAttribute("data-key")).toBe("seidr");
    expect(items[2]?.getAttribute("aria-selected")).toBe("true");
    expect(items[2]?.hasAttribute("data-selected")).toBe(true);
  });

  it("supports fine-grained composition via createListbox (Tier 2)", () => {
    const root = setup(() => {
      const lb = createListbox({ id: "custom-lb", defaultValue: "item-1" });
      const item1 = lb.createItem({ value: "item-1" });
      const item2 = lb.createItem({ value: "item-2", disabled: true });

      return lb.Root({ ariaLabel: "Custom Options" }, [
        lb.Section({}, [
          lb.SectionLabel({}, "Section 1"),
          item1.Item({}, [
            item1.ItemLabel({}, "Item One"),
            item1.ItemDescription({}, "First option description"),
            item1.ItemIndicator({}, "✓"),
          ]),
          item2.Item({}, [
            item2.ItemLabel({}, "Item Two"),
            item2.ItemDescription({}, "Second option description"),
            item2.ItemIndicator({}, "✓"),
          ]),
        ]),
      ]);
    });

    const rootEl = root.querySelector("[role='listbox']") as HTMLElement;
    const sectionEl = root.querySelector("[data-part='Section']") as HTMLElement;
    const sectionLabelEl = root.querySelector("[data-part='SectionLabel']") as HTMLElement;
    const items = Array.from(root.querySelectorAll("[role='option']")) as HTMLElement[];
    const itemLabelEl = root.querySelector("[data-part='ItemLabel']") as HTMLElement;
    const itemDescEl = root.querySelector("[data-part='ItemDescription']") as HTMLElement;
    const indicatorEl = root.querySelector("[data-part='ItemIndicator']") as HTMLElement;

    expect(rootEl).not.toBeNull();
    expect(sectionEl).not.toBeNull();
    expect(sectionEl.getAttribute("data-component")).toBe("Listbox");
    expect(sectionEl.getAttribute("data-part")).toBe("Section");

    expect(sectionLabelEl).not.toBeNull();
    expect(sectionLabelEl.getAttribute("data-component")).toBe("Listbox");
    expect(sectionLabelEl.getAttribute("data-part")).toBe("SectionLabel");

    expect(items.length).toBe(2);
    expect(items[0]?.getAttribute("aria-selected")).toBe("true");
    expect(items[1]?.getAttribute("aria-disabled")).toBe("true");
    expect(items[1]?.hasAttribute("data-disabled")).toBe(true);

    expect(itemLabelEl).not.toBeNull();
    expect(itemDescEl).not.toBeNull();
    expect(indicatorEl).not.toBeNull();

    expect(items[0]?.getAttribute("aria-labelledby")).toBe(itemLabelEl.id);
    expect(items[0]?.getAttribute("aria-describedby")).toBe(itemDescEl.id);
  });

  it("supports single selection clicking and firing onChange", () => {
    if (isSSR) return;

    const onChange = vi.fn();
    const root = setup(() =>
      Listbox({
        items: [
          { value: "a", label: "Alpha" },
          { value: "b", label: "Beta" },
          { value: "c", label: "Gamma" },
        ],
        defaultValue: "a",
        onChange,
      }),
    );

    const items = Array.from(root.querySelectorAll("[role='option']")) as HTMLElement[];

    expect(items[0]?.getAttribute("aria-selected")).toBe("true");
    expect(items[1]?.getAttribute("aria-selected")).toBe("false");

    items[1]?.click();

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith("b");

    expect(items[0]?.getAttribute("aria-selected")).toBe("false");
    expect(items[1]?.getAttribute("aria-selected")).toBe("true");
  });

  it("supports multiple selection mode", () => {
    if (isSSR) return;

    const onChange = vi.fn();
    const root = setup(() =>
      Listbox({
        selectionMode: "multiple",
        items: [
          { value: "red", label: "Red" },
          { value: "green", label: "Green" },
          { value: "blue", label: "Blue" },
        ],
        defaultValue: ["red"],
        onChange,
      }),
    );

    const rootEl = root.querySelector("[role='listbox']") as HTMLElement;
    const items = Array.from(root.querySelectorAll("[role='option']")) as HTMLElement[];

    expect(rootEl.getAttribute("aria-multiselectable")).toBe("true");
    expect(items[0]?.getAttribute("aria-selected")).toBe("true");
    expect(items[1]?.getAttribute("aria-selected")).toBe("false");

    // Click second item
    items[1]?.click();
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith(["red", "green"]);
    expect(items[0]?.getAttribute("aria-selected")).toBe("true");
    expect(items[1]?.getAttribute("aria-selected")).toBe("true");

    // Toggle first item off
    items[0]?.click();
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(onChange).toHaveBeenLastCalledWith(["green"]);
    expect(items[0]?.getAttribute("aria-selected")).toBe("false");
    expect(items[1]?.getAttribute("aria-selected")).toBe("true");
  });

  it("supports selectionMode='none'", () => {
    const root = setup(() =>
      Listbox({
        selectionMode: "none",
        items: [
          { value: "1", label: "One" },
          { value: "2", label: "Two" },
        ],
      }),
    );

    const items = Array.from(root.querySelectorAll("[role='option']")) as HTMLElement[];
    expect(items[0]?.hasAttribute("aria-selected")).toBe(false);
    expect(items[1]?.hasAttribute("aria-selected")).toBe(false);
  });

  it("skips disabled options and ignores clicks on disabled items", () => {
    if (isSSR) return;

    const onChange = vi.fn();
    const root = setup(() =>
      Listbox({
        items: [
          { value: "1", label: "One" },
          { value: "2", label: "Two", disabled: true },
          { value: "3", label: "Three" },
        ],
        defaultValue: "1",
        onChange,
      }),
    );

    const items = Array.from(root.querySelectorAll("[role='option']")) as HTMLElement[];
    const listboxEl = root.querySelector("[role='listbox']") as HTMLElement;

    items[1]?.click();
    expect(onChange).not.toHaveBeenCalled();
    expect(items[1]?.getAttribute("aria-selected")).toBe("false");

    // Test roving focus skipping disabled item
    items[0]?.focus();
    listboxEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));

    expect(getDocument().activeElement).toBe(items[2]);
  });

  it("supports keyboard navigation with ArrowDown, ArrowUp, Home, End, and Enter", () => {
    if (isSSR) return;

    const onChange = vi.fn();
    const root = setup(() =>
      Listbox({
        items: [
          { value: "1", label: "One" },
          { value: "2", label: "Two" },
          { value: "3", label: "Three" },
        ],
        onChange,
      }),
    );

    const listboxEl = root.querySelector("[role='listbox']") as HTMLElement;
    const items = Array.from(root.querySelectorAll("[role='option']")) as HTMLElement[];

    // Focus listbox root
    listboxEl.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    expect(getDocument().activeElement).toBe(items[0]);

    // Navigate down
    items[0]?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    expect(getDocument().activeElement).toBe(items[1]);

    // Navigate up
    items[1]?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    expect(getDocument().activeElement).toBe(items[0]);

    // End key
    items[0]?.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
    expect(getDocument().activeElement).toBe(items[2]);

    // Home key
    items[2]?.dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true }));
    expect(getDocument().activeElement).toBe(items[0]);

    // Enter to select
    items[0]?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith("1");
    expect(items[0]?.getAttribute("aria-selected")).toBe("true");
  });

  it("wraps around start and end when shouldFocusWrap is true", () => {
    if (isSSR) return;

    const root = setup(() =>
      Listbox({
        shouldFocusWrap: true,
        items: [
          { value: "1", label: "One" },
          { value: "2", label: "Two" },
          { value: "3", label: "Three" },
        ],
      }),
    );

    const listboxEl = root.querySelector("[role='listbox']") as HTMLElement;
    const items = Array.from(root.querySelectorAll("[role='option']")) as HTMLElement[];

    items[0]?.focus();
    listboxEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    expect(getDocument().activeElement).toBe(items[2]);

    items[2]?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    expect(getDocument().activeElement).toBe(items[0]);
  });

  it("supports horizontal orientation with ArrowRight and ArrowLeft", () => {
    if (isSSR) return;

    const root = setup(() =>
      Listbox({
        orientation: "horizontal",
        items: [
          { value: "1", label: "One" },
          { value: "2", label: "Two" },
          { value: "3", label: "Three" },
        ],
      }),
    );

    const rootEl = root.querySelector("[role='listbox']") as HTMLElement;
    const items = Array.from(root.querySelectorAll("[role='option']")) as HTMLElement[];

    expect(rootEl.getAttribute("data-orientation")).toBe("horizontal");
    expect(rootEl.getAttribute("aria-orientation")).toBe("horizontal");

    items[0]?.focus();
    items[0]?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    expect(getDocument().activeElement).toBe(items[1]);

    items[1]?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
    expect(getDocument().activeElement).toBe(items[0]);
  });

  it("supports controlled value via Value observable", () => {
    if (isSSR) return;

    const selectedVal = createValue("react", { id: "test-controlled-val" });
    const root = setup(() =>
      Listbox({
        value: selectedVal,
        items: [
          { value: "react", label: "React" },
          { value: "solid", label: "Solid" },
          { value: "seidr", label: "Seidr" },
        ],
      }),
    );

    const items = Array.from(root.querySelectorAll("[role='option']")) as HTMLElement[];

    expect(items[0]?.getAttribute("aria-selected")).toBe("true");
    expect(items[2]?.getAttribute("aria-selected")).toBe("false");

    selectedVal("seidr");

    expect(items[0]?.getAttribute("aria-selected")).toBe("false");
    expect(items[2]?.getAttribute("aria-selected")).toBe("true");
  });

  it("supports typeahead search navigation", () => {
    if (isSSR) return;

    const root = setup(() =>
      Listbox({
        items: [
          { value: "apple", label: "Apple" },
          { value: "banana", label: "Banana" },
          { value: "cherry", label: "Cherry" },
        ],
      }),
    );

    const listboxEl = root.querySelector("[role='listbox']") as HTMLElement;
    const items = Array.from(root.querySelectorAll("[role='option']")) as HTMLElement[];

    items[0]?.focus();
    listboxEl.dispatchEvent(new KeyboardEvent("keydown", { key: "c", bubbles: true }));

    expect(getDocument().activeElement).toBe(items[2]);
  });

  it("should have no accessibility violations (axe)", async () => {
    if (isSSR) return;

    const root = setup(() =>
      Listbox({
        ariaLabel: "Framework options",
        items: [
          { value: "react", label: "React" },
          { value: "solid", label: "Solid" },
          { value: "seidr", label: "Seidr" },
        ],
        defaultValue: "seidr",
      }),
    );

    expect(await axe(root)).toHaveNoViolations();
  });

  it("supports dynamic runtime additions and removals with reactive items", () => {
    const dynamicItems = createValue(
      [
        { value: "opt-1", label: "Option 1" },
        { value: "opt-2", label: "Option 2" },
      ],
      { id: "dyn-items" },
    );

    const root = setup(() =>
      Listbox({
        id: "dyn-listbox",
        items: dynamicItems,
      }),
    );

    let options = Array.from(root.querySelectorAll("[role='option']")) as HTMLElement[];
    expect(options).toHaveLength(2);
    expect(options[0]?.getAttribute("data-key")).toBe("opt-1");
    expect(options[1]?.getAttribute("data-key")).toBe("opt-2");

    if (!isSSR) {
      // Add a 3rd item at runtime
      dynamicItems((prev) => [...prev, { value: "opt-3", label: "Option 3" }]);
      options = Array.from(root.querySelectorAll("[role='option']")) as HTMLElement[];
      expect(options).toHaveLength(3);
      expect(options[2]?.getAttribute("data-key")).toBe("opt-3");

      // Click on newly added item to select it
      options[2]?.click();
      expect(options[2]?.getAttribute("aria-selected")).toBe("true");

      // Remove the 1st item at runtime
      dynamicItems((prev) => prev.filter((i) => i.value !== "opt-1"));
      options = Array.from(root.querySelectorAll("[role='option']")) as HTMLElement[];
      expect(options).toHaveLength(2);
      expect(options[0]?.getAttribute("data-key")).toBe("opt-2");
      expect(options[1]?.getAttribute("data-key")).toBe("opt-3");
    }
  });

  it("supports grouped sections with nested items", () => {
    const root = setup(() =>
      Listbox({
        id: "sections-listbox",
        items: [
          {
            type: "section",
            key: "sec-fruits",
            label: "Fruits",
            items: [
              { value: "apple", label: "Apple" },
              { value: "banana", label: "Banana" },
            ],
          },
          {
            type: "section",
            key: "sec-veggies",
            label: "Vegetables",
            items: [{ value: "carrot", label: "Carrot" }],
          },
        ],
      }),
    );

    const sections = Array.from(root.querySelectorAll("[data-part='Section']"));
    expect(sections).toHaveLength(2);

    const labels = Array.from(root.querySelectorAll("[data-part='SectionLabel']"));
    expect(labels).toHaveLength(2);
    expect(labels[0]?.textContent).toContain("Fruits");
    expect(labels[1]?.textContent).toContain("Vegetables");

    const options = Array.from(root.querySelectorAll("[role='option']"));
    expect(options).toHaveLength(3);
  });

  it("supports lb.List helper with custom renderItem and renderSection (Tier 2)", () => {
    const root = setup(() => {
      const lb = createListbox();
      return lb.Root({}, [
        lb.List(
          [
            { value: "custom-1", label: "Custom One" },
            { value: "custom-2", label: "Custom Two" },
          ],
          {
            renderItem: (itemVal, _key, item) =>
              item.Root({ className: "custom-item" }, [
                item.Label(
                  {},
                  itemVal.as((i) => `Prefix: ${i.label}`),
                ),
              ]),
          },
        ),
      ]);
    });

    const options = Array.from(root.querySelectorAll("[role='option']"));
    expect(options).toHaveLength(2);
    expect(options[0]?.className).toContain("custom-item");
    expect(options[0]?.textContent).toContain("Prefix: Custom One");
  });

  it("renders props.children in Tier-1 Listbox without relying on 2nd-arg children", () => {
    const root = setup(() =>
      Listbox({
        id: "children-listbox",
        items: [{ value: "a", label: "Alpha" }],
        children: $("li", { role: "presentation", dataTest: "extra" }, "Footer"),
      }),
    );

    expect(root.querySelectorAll("[role='option']")).toHaveLength(1);
    expect(root.querySelector("[data-test='extra']")?.textContent).toBe("Footer");
  });

  it("toggles off selected item in single-select mode unless disallowEmptySelection is true", () => {
    if (isSSR) return;

    const onChangeAllowEmpty = vi.fn();
    const root1 = setup(() =>
      Listbox({
        items: [
          { value: "a", label: "Alpha" },
          { value: "b", label: "Beta" },
        ],
        defaultValue: "a",
        disallowEmptySelection: false,
        onChange: onChangeAllowEmpty,
      }),
    );

    const items1 = Array.from(root1.querySelectorAll("[role='option']")) as HTMLElement[];
    expect(items1[0]?.getAttribute("aria-selected")).toBe("true");

    // Clicking already-selected item toggles it off
    items1[0]?.click();
    expect(onChangeAllowEmpty).toHaveBeenCalledTimes(1);
    expect(onChangeAllowEmpty).toHaveBeenCalledWith(null);
    expect(items1[0]?.getAttribute("aria-selected")).toBe("false");

    unmount();
    target.remove();

    const onChangeDisallowEmpty = vi.fn();
    const root2 = setup(() =>
      Listbox({
        items: [
          { value: "a", label: "Alpha" },
          { value: "b", label: "Beta" },
        ],
        defaultValue: "a",
        disallowEmptySelection: true,
        onChange: onChangeDisallowEmpty,
      }),
    );

    const items2 = Array.from(root2.querySelectorAll("[role='option']")) as HTMLElement[];
    items2[0]?.click();
    expect(onChangeDisallowEmpty).not.toHaveBeenCalled();
    expect(items2[0]?.getAttribute("aria-selected")).toBe("true");
  });

  it("does not render empty ItemDescription when description is omitted and reacts to in-place updates", () => {
    const items = createValue<ListboxNode[]>(
      [
        { value: "a", label: "Alpha", textValue: "Alpha", disabled: false },
        { value: "b", label: "Beta", description: "Second option", textValue: "Beta", disabled: false },
      ],
      { id: "reactive-item-fields" },
    );

    const root = setup(() =>
      Listbox({
        id: "desc-listbox",
        items,
        defaultValue: "a",
      }),
    );

    const options = Array.from(root.querySelectorAll("[role='option']")) as HTMLElement[];
    expect(options[0]?.querySelector("[data-part='ItemDescription']")).toBeNull();
    expect(options[0]?.hasAttribute("aria-describedby")).toBe(false);
    expect(options[1]?.querySelector("[data-part='ItemDescription']")?.textContent).toBe("Second option");
    expect(options[1]?.getAttribute("aria-describedby")).toBeTruthy();

    if (!isSSR) {
      // Update item "a" in place: add description, mark disabled, change textValue
      items([
        { value: "a", label: "Alpha Updated", description: "Now described", textValue: "Zeta", disabled: true },
        { value: "b", label: "Beta", textValue: "Yellow", disabled: false },
      ]);

      expect(options[0]?.querySelector("[data-part='ItemLabel']")?.textContent).toBe("Alpha Updated");
      expect(options[0]?.querySelector("[data-part='ItemDescription']")?.textContent).toBe("Now described");
      expect(options[0]?.getAttribute("aria-describedby")).toBeTruthy();
      expect(options[0]?.getAttribute("aria-disabled")).toBe("true");
      expect(options[0]?.getAttribute("tabindex")).toBe("-1");

      // Item "b" description removed -> element unmounted & aria-describedby cleared
      expect(options[1]?.querySelector("[data-part='ItemDescription']")).toBeNull();
      expect(options[1]?.hasAttribute("aria-describedby")).toBe(false);

      // Typeahead uses updated reactive textValue ("Yellow" for item "b")
      const listboxEl = root.querySelector("[role='listbox']") as HTMLElement;
      listboxEl.dispatchEvent(new KeyboardEvent("keydown", { key: "y", bubbles: true }));
      expect(options[1]?.hasAttribute("data-highlighted")).toBe(true);
    }
  });

  it("supports shouldUseVirtualFocus without stealing DOM focus from an external input", () => {
    if (isSSR) return;

    let lb!: ReturnType<typeof createListbox>;
    const root = setup(() => {
      lb = createListbox({
        id: "vf-listbox",
        shouldUseVirtualFocus: true,
        shouldFocusOnHover: true,
      });

      return $("div", {}, [
        $("input", { id: "vf-input", type: "text" }),
        lb.Root({ ariaLabel: "Virtual focus options" }, [
          lb.List([
            { value: "one", label: "One" },
            { value: "two", label: "Two" },
            { value: "three", label: "Three" },
          ]),
        ]),
      ]);
    });

    const inputEl = root.querySelector("#vf-input") as HTMLInputElement;
    const options = Array.from(root.querySelectorAll("[role='option']")) as HTMLElement[];

    // Virtual focus options should not be focusable via tabindex
    expect(options[0]?.getAttribute("tabindex")).toBeNull();
    expect(options[1]?.getAttribute("tabindex")).toBeNull();

    inputEl.focus();
    expect(getDocument().activeElement).toBe(inputEl);

    // Navigate via coordinator without moving DOM focus
    lb.handleRootKeyDown(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    expect(lb.highlightedValue()).toBe("two");
    expect(lb.activeDescendantId()).toBe("vf-listbox-item-two");
    expect(getDocument().activeElement).toBe(inputEl);

    // Pointer hover highlights without moving DOM focus
    options[2]?.dispatchEvent(new PointerEvent("pointermove", { pointerType: "mouse", bubbles: true }));
    expect(lb.highlightedValue()).toBe("three");
    expect(lb.activeDescendantId()).toBe("vf-listbox-item-three");
    expect(getDocument().activeElement).toBe(inputEl);

    // Pointer down calls preventDefault to preserve input focus
    const downEvent = new PointerEvent("pointerdown", { bubbles: true, cancelable: true });
    options[2]?.dispatchEvent(downEvent);
    expect(downEvent.defaultPrevented).toBe(true);
    expect(getDocument().activeElement).toBe(inputEl);
  });

  it("forwards custom dataComponent to auto-rendered item sub-parts and fires focusin once", () => {
    if (isSSR) return;

    const onFocusIn = vi.fn();
    const rootRef = createRef<HTMLUListElement>();
    const root = setup(() => {
      const lb = createListbox({ id: "delegated-lb", defaultValue: "x" });
      return lb.Root({ dataComponent: "Select", ref: rootRef, onfocusin: onFocusIn }, [
        lb.Item({
          value: "x",
          dataComponent: "Select",
          label: "Option X",
          description: "Desc X",
          indicator: "✓",
        }),
      ]);
    });

    const rootEl = root.querySelector("[role='listbox']") as HTMLElement;
    expect(rootRef()).toBe(rootEl);
    expect(rootEl.hasAttribute("onfocusin")).toBe(false);
    expect(root.querySelector("[data-part='ItemLabel']")?.getAttribute("data-component")).toBe("Select");
    expect(root.querySelector("[data-part='ItemDescription']")?.getAttribute("data-component")).toBe("Select");
    expect(root.querySelector("[data-part='ItemIndicator']")?.getAttribute("data-component")).toBe("Select");

    const optionEl = root.querySelector("[role='option']") as HTMLElement;
    optionEl.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    expect(onFocusIn).toHaveBeenCalledTimes(1);

    unmount();
    expect(rootRef()).toBeNull();
  });

  it("supports shared collection utilities (isCollectionSection & flattenNodes)", () => {
    const nodes: ListboxNode[] = [
      { value: "standalone", label: "Standalone" },
      {
        type: "section",
        key: "group-1",
        label: "Group 1",
        items: [
          { value: "a", label: "A" },
          { value: "b", label: "B" },
        ],
      },
    ];

    expect(isCollectionSection(nodes[0]!)).toBe(false);
    expect(isCollectionSection(nodes[1]!)).toBe(true);

    const flat = flattenNodes(nodes);
    expect(flat.map((item) => item.value)).toEqual(["standalone", "a", "b"]);
  });

  it("supports shared Option A createOverlayPortal without mutating defaultTarget", () => {
    const doc = getDocument();
    const customTarget = doc.createElement("div");
    doc.body.appendChild(customTarget);

    try {
      const Portal = createOverlayPortal({ defaultTarget: customTarget, name: "TestPortal" });

      setup(() =>
        $("div", {}, [
          Portal({}, $("span", { dataTest: "portaled-1" }, "First")),
          Portal({}, $("span", { dataTest: "portaled-2" }, "Second")),
          Portal({ portal: false }, $("span", { dataTest: "inline" }, "Inline")),
        ]),
      );

      if (isSSR) {
        expect(customTarget.querySelector("[data-test='portaled-1']")).toBeNull();
        expect(target.querySelector("[data-test='inline']")?.textContent).toBe("Inline");
      } else {
        expect(customTarget.querySelector("[data-test='portaled-1']")?.textContent).toBe("First");
        expect(customTarget.querySelector("[data-test='portaled-2']")?.textContent).toBe("Second");
        expect(target.querySelector("[data-test='inline']")?.textContent).toBe("Inline");
      }
    } finally {
      customTarget.remove();
    }
  });

  it("keeps controlled selection strictly one-way when onChange rejects updates", () => {
    if (isSSR) return;

    const val = createValue<string | null>("apple");
    const onChange = vi.fn(); // intentionally ignores updates

    const root = setup(() => {
      const lb = createListbox({
        id: "ctrl-reject-lb",
        value: val,
        onChange,
      });
      const apple = lb.createItem({ value: "apple" });
      const mango = lb.createItem({ value: "mango" });

      return lb.Root({ ariaLabel: "Fruits" }, [
        apple.Item({}, [apple.ItemLabel({}, "Apple"), apple.ItemIndicator({}, "✓")]),
        mango.Item({}, [mango.ItemLabel({}, "Mango"), mango.ItemIndicator({}, "✓")]),
      ]);
    });

    const getOptions = () => Array.from(root.querySelectorAll<HTMLElement>("[role='option']"));
    const expectSelected = (expectedKey: string | null) => {
      for (const el of getOptions()) {
        const key = el.getAttribute("data-key");
        const isSel = key === expectedKey;
        expect(el.getAttribute("aria-selected")).toBe(isSel ? "true" : "false");
        expect(el.hasAttribute("data-selected")).toBe(isSel);
        expect(Boolean(el.querySelector("[data-part='ItemIndicator']"))).toBe(isSel);
      }
    };

    expectSelected("apple");

    // 1. Clicking another option while parent rejects leaves selection on "apple"
    const mangoEl = getOptions().find((el) => el.getAttribute("data-key") === "mango")!;
    mangoEl.click();
    expect(onChange).toHaveBeenCalledWith("mango");
    expectSelected("apple");

    // 2. Clicking currently selected option to deselect while parent rejects leaves selection on "apple"
    const appleEl = getOptions().find((el) => el.getAttribute("data-key") === "apple")!;
    appleEl.click();
    expect(onChange).toHaveBeenCalledWith(null);
    expectSelected("apple");

    // 3. External parent write updates DOM & indicator immediately
    val("mango");
    expectSelected("mango");

    val(null);
    expectSelected(null);
  });

  it("navigates items in DOM order even when registered in reverse order", () => {
    if (isSSR) return;

    const options = createValue<ListboxNode[]>([
      { value: "first", label: "First" },
      { value: "second", label: "Second" },
      { value: "third", label: "Third" },
    ]);

    const root = setup(() =>
      Listbox({
        id: "dom-order-lb",
        items: options,
      }),
    );

    const listEl = root.querySelector("[role='listbox']") as HTMLElement;

    // Simulate filter clear / batch re-insertion (List.update inserts in reverse order)
    options([]);
    options([
      { value: "first", label: "First" },
      { value: "second", label: "Second" },
      { value: "third", label: "Third" },
    ]);

    const getHighlighted = () =>
      Array.from(root.querySelectorAll<HTMLElement>("[role='option']"))
        .find((el) => el.hasAttribute("data-highlighted"))
        ?.getAttribute("data-key");

    // Navigate to first item (Home) and confirm ArrowDown/ArrowUp follow DOM order
    listEl.dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true }));
    expect(getHighlighted()).toBe("first");

    listEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    expect(getHighlighted()).toBe("second");

    listEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    expect(getHighlighted()).toBe("third");

    listEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    expect(getHighlighted()).toBe("second");
  });
});
