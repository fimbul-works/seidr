import { createComponent, createRef, createValue, isValue, mount, type SeidrChild } from "@fimbul-works/seidr";
import { describeDualMode } from "@fimbul-works/seidr/testing";
import { axe } from "vi-axe";
import { afterEach, expect, it, vi } from "vitest";
import { createToggleGroup, ToggleGroup, type ToggleGroupItemData } from "./index.js";

describeDualMode("ToggleGroup", ({ getDocument, isSSR }) => {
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
      const group = createToggleGroup({ id: "test-toggle-group", defaultValue: "cats" });
      return group.Root({}, [
        group.Item({ value: "dogs" }, "Dogs"),
        group.Item({ value: "cats" }, "Cats"),
        group.Item({ value: "dragons" }, "Dragons"),
      ]);
    });

    const groupEl = root.querySelector("[role='group']") as HTMLElement;
    const items = root.querySelectorAll("[data-part='Item']");

    expect(groupEl).not.toBeNull();
    expect(items.length).toBe(3);

    // Semantic data attributes
    expect(groupEl.getAttribute("data-component")).toBe("ToggleGroup");
    expect(groupEl.getAttribute("data-part")).toBe("Root");
    expect(groupEl.getAttribute("data-orientation")).toBe("horizontal");

    expect(items[0]?.getAttribute("data-component")).toBe("ToggleGroup");
    expect(items[0]?.getAttribute("data-part")).toBe("Item");
    expect(items[0]?.getAttribute("aria-pressed")).toBe("false");
    expect(items[0]?.hasAttribute("data-pressed")).toBe(false);

    expect(items[1]?.getAttribute("aria-pressed")).toBe("true");
    expect(items[1]?.hasAttribute("data-pressed")).toBe(true);

    expect(items[2]?.getAttribute("aria-pressed")).toBe("false");
  });

  it("supports single selection clicking and toggling off", () => {
    if (isSSR) return;
    const onChange = vi.fn();
    const root = setup(() =>
      ToggleGroup({
        id: "tg-single",
        defaultValue: "cats",
        onChange,
        items: [
          { value: "dogs", label: "Dogs" },
          { value: "cats", label: "Cats" },
          { value: "dragons", label: "Dragons" },
        ],
      }),
    );

    const items = root.querySelectorAll("[data-part='Item']");
    const dragonsBtn = items[2] as HTMLButtonElement;
    const catsBtn = items[1] as HTMLButtonElement;

    expect(catsBtn.getAttribute("aria-pressed")).toBe("true");
    expect(dragonsBtn.getAttribute("aria-pressed")).toBe("false");

    // Click dragons
    dragonsBtn.click();
    expect(onChange).toHaveBeenCalledWith("dragons");
    expect(dragonsBtn.getAttribute("aria-pressed")).toBe("true");
    expect(catsBtn.getAttribute("aria-pressed")).toBe("false");

    // Click dragons again to toggle off
    dragonsBtn.click();
    expect(onChange).toHaveBeenCalledWith(null);
    expect(dragonsBtn.getAttribute("aria-pressed")).toBe("false");
  });

  it("prevents deselecting when disallowEmptySelection is true", () => {
    if (isSSR) return;
    const onChange = vi.fn();
    const root = setup(() =>
      ToggleGroup({
        id: "tg-required",
        defaultValue: "cats",
        disallowEmptySelection: true,
        onChange,
        items: [
          { value: "dogs", label: "Dogs" },
          { value: "cats", label: "Cats" },
        ],
      }),
    );

    const items = root.querySelectorAll("[data-part='Item']");
    const catsBtn = items[1] as HTMLButtonElement;

    expect(catsBtn.getAttribute("aria-pressed")).toBe("true");

    // Clicking already-selected item when disallowEmptySelection=true should remain selected
    catsBtn.click();
    expect(catsBtn.getAttribute("aria-pressed")).toBe("true");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("supports multiple selection", () => {
    if (isSSR) return;
    const onChange = vi.fn();
    const root = setup(() =>
      ToggleGroup({
        id: "tg-multi",
        multiple: true,
        defaultValue: ["bold"],
        onChange,
        items: [
          { value: "bold", label: "Bold" },
          { value: "italic", label: "Italic" },
          { value: "underline", label: "Underline" },
        ],
      }),
    );

    const items = root.querySelectorAll("[data-part='Item']");
    const boldBtn = items[0] as HTMLButtonElement;
    const italicBtn = items[1] as HTMLButtonElement;

    expect(boldBtn.getAttribute("aria-pressed")).toBe("true");
    expect(italicBtn.getAttribute("aria-pressed")).toBe("false");

    // Toggle italic on
    italicBtn.click();
    expect(onChange).toHaveBeenCalledWith(["bold", "italic"]);
    expect(boldBtn.getAttribute("aria-pressed")).toBe("true");
    expect(italicBtn.getAttribute("aria-pressed")).toBe("true");

    // Toggle bold off
    boldBtn.click();
    expect(onChange).toHaveBeenCalledWith(["italic"]);
    expect(boldBtn.getAttribute("aria-pressed")).toBe("false");
    expect(italicBtn.getAttribute("aria-pressed")).toBe("true");
  });

  it("respects group disabled and item disabled states", () => {
    if (isSSR) return;
    const onChange = vi.fn();
    const root = setup(() =>
      ToggleGroup({
        id: "tg-disabled-item",
        defaultValue: "left",
        onChange,
        items: [
          { value: "left", label: "Left" },
          { value: "center", label: "Center", disabled: true },
          { value: "right", label: "Right" },
        ],
      }),
    );

    const items = root.querySelectorAll("[data-part='Item']");
    const centerBtn = items[1] as HTMLButtonElement;

    expect(centerBtn.disabled).toBe(true);
    expect(centerBtn.hasAttribute("data-disabled")).toBe(true);

    centerBtn.click();
    expect(onChange).not.toHaveBeenCalled();
    expect(centerBtn.getAttribute("aria-pressed")).toBe("false");
  });

  it("handles keyboard roving focus in horizontal orientation", () => {
    if (isSSR) return; // Keyboard focus events require full client DOM

    const root = setup(() =>
      ToggleGroup({
        id: "tg-kbd-h",
        defaultValue: "dogs",
        items: [
          { value: "dogs", label: "Dogs" },
          { value: "cats", label: "Cats" },
          { value: "dragons", label: "Dragons" },
        ],
      }),
    );

    const items = root.querySelectorAll("[data-part='Item']") as NodeListOf<HTMLButtonElement>;
    const [dogs, cats, dragons] = Array.from(items);

    expect(dogs.tabIndex).toBe(0);
    expect(cats.tabIndex).toBe(-1);
    expect(dragons.tabIndex).toBe(-1);

    dogs.focus();

    // ArrowRight moves focus to cats
    dogs.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    expect(cats.tabIndex).toBe(0);
    expect(dogs.tabIndex).toBe(-1);

    // ArrowLeft moves focus back to dogs
    cats.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
    expect(dogs.tabIndex).toBe(0);

    // End key moves focus to dragons
    dogs.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
    expect(dragons.tabIndex).toBe(0);

    // Home key moves focus to dogs
    dragons.dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true }));
    expect(dogs.tabIndex).toBe(0);

    // Space activates dogs (toggles it off)
    dogs.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true }));
    expect(dogs.getAttribute("aria-pressed")).toBe("false");
  });

  it("handles keyboard roving focus in vertical orientation", () => {
    if (isSSR) return;

    const root = setup(() =>
      ToggleGroup({
        id: "tg-kbd-v",
        orientation: "vertical",
        defaultValue: "one",
        items: [
          { value: "one", label: "One" },
          { value: "two", label: "Two" },
          { value: "three", label: "Three" },
        ],
      }),
    );

    const items = root.querySelectorAll("[data-part='Item']") as NodeListOf<HTMLButtonElement>;
    const [one, two] = Array.from(items);

    one.focus();

    // ArrowDown moves focus to two
    one.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    expect(two.tabIndex).toBe(0);
    expect(one.tabIndex).toBe(-1);

    // ArrowUp moves focus back to one
    two.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    expect(one.tabIndex).toBe(0);
  });

  it("reacts to controlled reactive value updates", () => {
    const controlledVal = createValue<string | null>("alpha", { id: "tg-ctrl-val" });

    const root = setup(() =>
      ToggleGroup({
        id: "tg-reactive",
        value: controlledVal,
        items: [
          { value: "alpha", label: "Alpha" },
          { value: "beta", label: "Beta" },
        ],
      }),
    );

    const items = root.querySelectorAll("[data-part='Item']");
    expect(items[0]?.getAttribute("aria-pressed")).toBe("true");
    expect(items[1]?.getAttribute("aria-pressed")).toBe("false");

    controlledVal("beta");

    expect(items[0]?.getAttribute("aria-pressed")).toBe("false");
    expect(items[1]?.getAttribute("aria-pressed")).toBe("true");
  });

  it("should pass axe accessibility checks", async () => {
    if (isSSR) return;

    const root = setup(() =>
      ToggleGroup({
        id: "axe-toggle-group",
        ariaLabel: "Text formatting options",
        defaultValue: "bold",
        items: [
          { value: "bold", label: "Bold" },
          { value: "italic", label: "Italic" },
          { value: "underline", label: "Underline" },
        ],
      }),
    );

    expect(await axe(root)).toHaveNoViolations();
  });

  it("should support dynamic reactive item lists with List() in Tier 1", () => {
    let setItems!: (items: { value: string; label: string }[]) => void;

    const root = setup(() => {
      const itemsValue = createValue<ToggleGroupItemData[]>([
        { value: "bold", label: "Bold" },
        { value: "italic", label: "Italic" },
      ]);
      setItems = (newItems) => itemsValue(newItems);

      return ToggleGroup({
        id: "tg-dynamic-list",
        defaultValue: "bold",
        items: itemsValue,
      });
    });

    let items = root.querySelectorAll("[data-part='Item']");
    expect(items.length).toBe(2);
    expect(items[0]?.textContent).toContain("Bold");
    expect(items[0]?.getAttribute("aria-pressed")).toBe("true");

    if (!isSSR) {
      setItems([
        { value: "bold", label: "Bold (Updated)" },
        { value: "italic", label: "Italic" },
        { value: "underline", label: "Underline" },
      ]);

      items = root.querySelectorAll("[data-part='Item']");
      expect(items.length).toBe(3);
      expect(items[0]?.textContent).toContain("Bold (Updated)");
      expect(items[2]?.textContent).toContain("Underline");
      expect(items[0]?.getAttribute("aria-pressed")).toBe("true");
    }
  });

  it("supports group.List helper in Tier 2 coordinator with custom renderItem", () => {
    const root = setup(() => {
      const group = createToggleGroup({ id: "tg-tier2-list", defaultValue: "opt-1" });
      const dynamicItems = createValue<ToggleGroupItemData[]>([
        { value: "opt-1", label: "Option 1" },
        { value: "opt-2", label: "Option 2" },
      ]);

      return group.Root({}, [
        group.List(dynamicItems, {
          renderItem: (itemVal, key, inst) =>
            inst.Item(
              { value: key, className: "custom-item" },
              itemVal.as((i) => `Prefixed: ${i.label}`),
            ),
        }),
      ]);
    });

    const items = root.querySelectorAll("[data-part='Item']");
    expect(items.length).toBe(2);
    expect(items[0]?.textContent).toContain("Prefixed: Option 1");
    expect(items[1]?.textContent).toContain("Prefixed: Option 2");
    expect(items[0]?.classList.contains("custom-item")).toBe(true);
    expect(items[0]?.getAttribute("aria-pressed")).toBe("true");
  });

  it("forwards ARIA and DOM rest props in Tier-1 ToggleGroup and defaults to div", () => {
    const root = setup(() =>
      ToggleGroup({
        id: "tg-rest-props",
        ariaLabel: "Formatting controls",
        className: "custom-root",
        dataTest: "my-group",
        items: [{ value: "a", label: "A" }],
      }),
    );

    const groupEl = root.querySelector("[role='group']") as HTMLElement;
    expect(groupEl).not.toBeNull();
    expect(groupEl.tagName.toLowerCase()).toBe("div");
    expect(groupEl.getAttribute("aria-label")).toBe("Formatting controls");
    expect(groupEl.classList.contains("custom-root")).toBe(true);
    expect(groupEl.getAttribute("data-test")).toBe("my-group");
  });

  it("supports controlled read-only DerivedValue in single and multiple modes without crashing", () => {
    if (isSSR) return;

    const singleSource = createValue<string | null>("left");
    const singleDerived = singleSource.as((v) => v);
    const onSingleChange = vi.fn((next: string | null) => singleSource(next));

    const root1 = setup(() =>
      ToggleGroup({
        id: "tg-derived-single",
        value: singleDerived,
        onChange: onSingleChange,
        items: [
          { value: "left", label: "Left" },
          { value: "right", label: "Right" },
        ],
      }),
    );

    const singleItems = root1.querySelectorAll("[data-part='Item']") as NodeListOf<HTMLButtonElement>;
    expect(singleItems[0]?.getAttribute("aria-pressed")).toBe("true");
    singleItems[1]?.click();
    expect(onSingleChange).toHaveBeenCalledWith("right");
    expect(singleItems[1]?.getAttribute("aria-pressed")).toBe("true");
    expect(singleItems[0]?.getAttribute("aria-pressed")).toBe("false");

    unmount();
    target.remove();

    const multiSource = createValue<string[]>(["bold"]);
    const multiDerived = multiSource.as((v) => v);
    const onMultiChange = vi.fn((next: string[]) => multiSource(next));

    const root2 = setup(() =>
      ToggleGroup({
        id: "tg-derived-multi",
        multiple: true,
        value: multiDerived,
        onChange: onMultiChange,
        items: [
          { value: "bold", label: "Bold" },
          { value: "italic", label: "Italic" },
        ],
      }),
    );

    const multiItems = root2.querySelectorAll("[data-part='Item']") as NodeListOf<HTMLButtonElement>;
    expect(multiItems[0]?.getAttribute("aria-pressed")).toBe("true");
    multiItems[1]?.click();
    expect(onMultiChange).toHaveBeenCalledWith(["bold", "italic"]);
    expect(multiItems[1]?.getAttribute("aria-pressed")).toBe("true");
  });

  it("updates item tabIndex reactively when item disabled observable changes", () => {
    if (isSSR) return;

    const firstDisabled = createValue(false);
    const root = setup(() => {
      const group = createToggleGroup({ id: "tg-reactive-disabled", defaultValue: "a" });
      return group.Root({}, [
        group.Item({ value: "a", disabled: firstDisabled }, "A"),
        group.Item({ value: "b" }, "B"),
      ]);
    });

    const [btnA, btnB] = Array.from(root.querySelectorAll("[data-part='Item']")) as HTMLButtonElement[];
    expect(btnA.tabIndex).toBe(0);
    expect(btnB.tabIndex).toBe(-1);

    firstDisabled(true);
    expect(btnA.disabled).toBe(true);
    expect(btnA.tabIndex).toBe(-1);
    expect(btnB.tabIndex).toBe(0);

    firstDisabled(false);
    expect(btnA.disabled).toBe(false);
  });

  it("renders non-button ToggleGroupItem with role='button', aria-disabled, no native disabled/type, and userRef forwarding", () => {
    if (isSSR) return;

    const divRef = createRef<HTMLDivElement>();
    const isItemDisabled = createValue(false);
    const onUserClick = vi.fn();

    const root = setup(() => {
      const group = createToggleGroup({ id: "tg-non-button", defaultValue: "one" });
      return group.Root({}, [
        group.Item(
          {
            as: "div",
            value: "one",
            ref: divRef,
            disabled: isItemDisabled,
            onclick: onUserClick,
          },
          "One",
        ),
        group.Item({ as: "div", value: "two" }, "Two"),
      ]);
    });

    const items = root.querySelectorAll("[data-part='Item']");
    const itemOne = items[0] as HTMLDivElement;

    expect(itemOne.tagName.toLowerCase()).toBe("div");
    expect(itemOne.getAttribute("role")).toBe("button");
    expect(itemOne.hasAttribute("type")).toBe(false);
    expect(itemOne.hasAttribute("disabled")).toBe(false);
    expect(itemOne.hasAttribute("aria-disabled")).toBe(false);
    expect(divRef()).toBe(itemOne);

    // Click toggles off
    itemOne.click();
    expect(onUserClick).toHaveBeenCalledTimes(1);
    expect(itemOne.getAttribute("aria-pressed")).toBe("false");

    // Disable item reactively
    isItemDisabled(true);
    expect(itemOne.getAttribute("aria-disabled")).toBe("true");
    expect(itemOne.hasAttribute("data-disabled")).toBe(true);
    expect(itemOne.hasAttribute("disabled")).toBe(false);

    // Click ignored while disabled
    itemOne.click();
    expect(itemOne.getAttribute("aria-pressed")).toBe("false");

    // Unmount clears forwarded ref
    unmount();
    expect(divRef()).toBeNull();
  });

  it("respects defaultPrevented in composed user onclick and onkeydown handlers", () => {
    if (isSSR) return;

    const root = setup(() => {
      const group = createToggleGroup({ id: "tg-prevent-default" });
      return group.Root({}, [
        group.Item(
          {
            value: "guarded",
            onclick: (e: MouseEvent) => e.preventDefault(),
            onkeydown: (e: KeyboardEvent) => e.preventDefault(),
          },
          "Guarded",
        ),
      ]);
    });

    const btn = root.querySelector("[data-part='Item']") as HTMLButtonElement;
    btn.click();
    expect(btn.getAttribute("aria-pressed")).toBe("false");

    btn.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true }));
    expect(btn.getAttribute("aria-pressed")).toBe("false");
  });

  it("tracks inner observables on item.disabled, item.label, and item.ariaLabel inside List()", () => {
    if (isSSR) return;

    const itemDisabled = createValue(false);
    const itemLabel = createValue("Initial");
    const itemAriaLabel = createValue<string | undefined>("Initial aria");

    const itemsValue = createValue<ToggleGroupItemData[]>([
      {
        value: "dyn",
        label: itemLabel,
        ariaLabel: itemAriaLabel,
        disabled: itemDisabled,
      },
      {
        value: "other",
        label: "Other",
      },
    ]);

    const root = setup(() =>
      ToggleGroup({
        id: "tg-inner-obs",
        defaultValue: "dyn",
        items: itemsValue,
      }),
    );

    const [dynBtn, otherBtn] = Array.from(root.querySelectorAll("[data-part='Item']")) as HTMLButtonElement[];
    expect(dynBtn.textContent).toBe("Initial");
    expect(dynBtn.getAttribute("aria-label")).toBe("Initial aria");
    expect(dynBtn.disabled).toBe(false);
    expect(dynBtn.tabIndex).toBe(0);

    // Mutate inner observables without replacing items array
    itemLabel("Updated");
    itemAriaLabel("Updated aria");
    itemDisabled(true);

    expect(dynBtn.textContent).toBe("Updated");
    expect(dynBtn.getAttribute("aria-label")).toBe("Updated aria");
    expect(dynBtn.disabled).toBe(true);
    expect(dynBtn.hasAttribute("data-disabled")).toBe(true);
    expect(dynBtn.tabIndex).toBe(-1);
    expect(otherBtn.tabIndex).toBe(0);
  });

  it("keeps static controlled value unwrapped for single and multiple modes", () => {
    let staticSingle!: ReturnType<typeof createToggleGroup>;
    let staticMulti!: ReturnType<typeof createToggleGroup>;
    let uncontrolled!: ReturnType<typeof createToggleGroup>;
    let writable!: ReturnType<typeof createToggleGroup>;
    const source = createValue<string | null>("a");

    setup(() => {
      staticSingle = createToggleGroup({ value: "a" });
      staticMulti = createToggleGroup({ multiple: true, value: ["a"] });
      uncontrolled = createToggleGroup({ defaultValue: "b" });
      writable = createToggleGroup({ value: source });
      return staticSingle.Root({}, [staticSingle.Item({ value: "a" }, "A")]);
    });

    expect(isValue(staticSingle.value)).toBe(false);
    expect(staticSingle.value).toBe("a");
    expect(isValue(staticMulti.value)).toBe(false);
    expect(staticMulti.value).toEqual(["a"]);

    expect(isValue(uncontrolled.value) && uncontrolled.value.isDerived).toBe(true);
    expect(isValue(writable.value) && writable.value.isDerived).toBe(true);
  });

  it("prunes removed active toggles from selection while not firing onChange on full unmount", async () => {
    if (isSSR) return;

    const items = createValue([
      { value: "wifi", label: "Wi-Fi" },
      { value: "bt", label: "Bluetooth" },
      { value: "airdrop", label: "AirDrop" },
    ]);
    const active = createValue<string[]>(["wifi", "airdrop"]);
    const onChange = vi.fn((vals: string[]) => active(vals));

    setup(() =>
      ToggleGroup({
        id: "dynamic-prune-tg",
        multiple: true,
        value: active,
        onChange,
        items,
      }),
    );

    items([
      { value: "wifi", label: "Wi-Fi" },
      { value: "bt", label: "Bluetooth" },
    ]);
    await Promise.resolve();

    expect(onChange).toHaveBeenCalledWith(["wifi"]);
    expect(active()).toEqual(["wifi"]);

    onChange.mockClear();
    unmount();
    await Promise.resolve();
    expect(onChange).not.toHaveBeenCalled();
  });
});
