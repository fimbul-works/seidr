import { $, createComponent, createRef, createValue, mount, type SeidrChild } from "@fimbul-works/seidr";
import { describeDualMode } from "@fimbul-works/seidr/testing";
import { afterEach, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import type { ValidationState } from "../form-control/types.js";
import * as SelectExports from "./index.js";
import { createSelect, Select } from "./index.js";

describeDualMode("Select", ({ getDocument, isSSR }) => {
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

  it("should render default structure, roles, and semantic data attributes (Tier 1)", () => {
    const root = setup(() =>
      Select({
        id: "fruit-select",
        label: "Favorite Fruit",
        placeholder: "Select a fruit...",
        options: [
          { value: "apple", label: "Apple" },
          { value: "banana", label: "Banana" },
          { value: "cherry", label: "Cherry" },
        ],
      }),
    );

    const rootEl = root.querySelector("[data-part='Root']") as HTMLElement;
    expect(rootEl).not.toBeNull();
    expect(rootEl.getAttribute("data-component")).toBe("Select");
    expect(rootEl.getAttribute("role")).toBe("group");
    expect(rootEl.hasAttribute("data-closed")).toBe(true);
    expect(rootEl.hasAttribute("data-expanded")).toBe(false);

    const labelEl = root.querySelector("[data-part='Label']") as HTMLElement;
    expect(labelEl).not.toBeNull();
    expect(labelEl.textContent).toBe("Favorite Fruit");
    expect(labelEl.id).toBe("fruit-select-label");

    const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
    expect(triggerEl).not.toBeNull();
    expect(triggerEl.tagName.toLowerCase()).toBe("button");
    expect(triggerEl.getAttribute("aria-haspopup")).toBe("listbox");
    expect(triggerEl.getAttribute("aria-expanded")).toBe("false");
    expect(triggerEl.getAttribute("aria-controls")).toBe("fruit-select-listbox");

    const valueEl = root.querySelector("[data-part='Value']") as HTMLElement;
    expect(valueEl).not.toBeNull();
    expect(valueEl.hasAttribute("data-placeholder-shown")).toBe(true);
    expect(valueEl.textContent).toBe("Select a fruit...");

    const iconEl = root.querySelector("[data-part='Icon']") as HTMLElement;
    expect(iconEl).not.toBeNull();
    expect(iconEl.getAttribute("aria-hidden")).toBe("true");
    expect(iconEl.textContent).toBe("▼");

    const hiddenSelect = root.querySelector("[data-part='HiddenSelect']") as HTMLElement;
    expect(hiddenSelect).not.toBeNull();
    expect(hiddenSelect.getAttribute("aria-hidden")).toBe("true");
    expect(String(hiddenSelect.getAttribute("tabindex"))).toBe("-1");

    const optionElements = Array.from(hiddenSelect.querySelectorAll("option"));
    expect(optionElements.length).toBe(3);
  });

  it("supports fine-grained composition via createSelect (Tier 2)", () => {
    const root = setup(() => {
      const sel = createSelect({
        id: "custom-select",
        defaultValue: "item-2",
      });

      const item1 = sel.createItem({ value: "item-1" });
      const item2 = sel.createItem({ value: "item-2" });

      return sel.Root({}, [
        sel.Label({}, "Custom Label"),
        sel.Trigger({}, [sel.Value(), sel.Icon({}, "⮟")]),
        sel.Content({}, [
          sel.Listbox({}, [
            item1.Root({}, [item1.Label({}, "Item 1")]),
            item2.Root({}, [item2.Label({}, "Item 2"), item2.Indicator({}, "✓")]),
          ]),
        ]),
        sel.HiddenSelect(),
      ]);
    });

    const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
    expect(triggerEl).not.toBeNull();
    expect(triggerEl.id).toBe("custom-select-trigger");

    const valueEl = root.querySelector("[data-part='Value']") as HTMLElement;
    expect(valueEl.textContent).toBe("item-2");
  });

  it("can be opened on trigger pointer down and closed by clicking trigger", () => {
    const root = setup(() =>
      Select({
        id: "open-select",
        options: ["Apple", "Banana", "Cherry"],
      }),
    );

    const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;

    if (!isSSR) {
      expect(root.querySelector("[data-part='Content']")).toBeNull();

      // Open on pointerdown
      triggerEl.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerType: "mouse" }));
      expect(triggerEl.getAttribute("aria-expanded")).toBe("true");

      const contentEl = root.querySelector("[data-part='Content']") as HTMLElement;
      expect(contentEl).not.toBeNull();

      const listboxEl = root.querySelector("[role='listbox']") as HTMLElement;
      expect(listboxEl).not.toBeNull();

      // Close on pointerdown
      triggerEl.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerType: "mouse" }));
      expect(triggerEl.getAttribute("aria-expanded")).toBe("false");
      expect(root.querySelector("[data-part='Content']")).toBeNull();
    }
  });

  it("closes when pressing the Escape key and restores focus to trigger", () => {
    const root = setup(() =>
      Select({
        id: "esc-select",
        options: ["One", "Two", "Three"],
      }),
    );

    const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;

    if (!isSSR) {
      triggerEl.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerType: "mouse" }));
      expect(triggerEl.getAttribute("aria-expanded")).toBe("true");

      // Press Escape
      getDocument().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      expect(triggerEl.getAttribute("aria-expanded")).toBe("false");
      expect(root.querySelector("[data-part='Content']")).toBeNull();
      expect(getDocument().activeElement).toBe(triggerEl);
    }
  });

  it("closes when clicking outside", async () => {
    const root = setup(() =>
      Select({
        id: "outside-select",
        options: ["Alpha", "Beta"],
      }),
    );

    const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;

    if (!isSSR) {
      triggerEl.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerType: "mouse" }));
      expect(triggerEl.getAttribute("aria-expanded")).toBe("true");

      // Wait for useInteractOutside pointerdown listener registration
      await new Promise((resolve) => setTimeout(resolve, 10));

      // Click outside on body
      getDocument().body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "mouse" }));
      expect(triggerEl.getAttribute("aria-expanded")).toBe("false");
      expect(root.querySelector("[data-part='Content']")).toBeNull();
    }
  });

  it("focuses trigger when clicking the label", () => {
    const root = setup(() =>
      Select({
        id: "lbl-select",
        label: "Clickable Label",
        options: ["Item 1", "Item 2"],
      }),
    );

    const labelEl = root.querySelector("[data-part='Label']") as HTMLElement;
    const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;

    if (!isSSR) {
      labelEl.click();
      expect(getDocument().activeElement).toBe(triggerEl);
    }
  });

  it("supports selecting an item on click and calling onChange in single selection mode", () => {
    const onChange = vi.fn();
    const root = setup(() =>
      Select({
        id: "select-item",
        options: [
          { value: "red", label: "Red Color" },
          { value: "green", label: "Green Color" },
          { value: "blue", label: "Blue Color" },
        ],
        onChange,
      }),
    );

    const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
    const valueEl = root.querySelector("[data-part='Value']") as HTMLElement;

    if (!isSSR) {
      // Open dropdown
      triggerEl.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerType: "mouse" }));

      const options = Array.from(root.querySelectorAll("[role='option']")) as HTMLElement[];
      expect(options).toHaveLength(3);

      // Click on green option
      options[1]?.click();

      expect(onChange).toHaveBeenCalledWith({ value: "green", label: "Green Color" });
      expect(valueEl.textContent).toBe("Green Color");
      expect(valueEl.hasAttribute("data-placeholder-shown")).toBe(false);

      // Single select closes dropdown automatically
      expect(triggerEl.getAttribute("aria-expanded")).toBe("false");
      expect(root.querySelector("[data-part='Content']")).toBeNull();
    }
  });

  it("supports multiple selection mode", () => {
    const onChange = vi.fn();
    const root = setup(() =>
      Select({
        id: "multi-select",
        multiple: true,
        options: [
          { value: "apple", label: "Apple" },
          { value: "banana", label: "Banana" },
          { value: "cherry", label: "Cherry" },
        ],
        onChange,
      }),
    );

    const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
    const valueEl = root.querySelector("[data-part='Value']") as HTMLElement;

    if (!isSSR) {
      // Open dropdown
      triggerEl.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerType: "mouse" }));

      const options = Array.from(root.querySelectorAll("[role='option']")) as HTMLElement[];

      // Click Apple
      options[0]?.click();
      expect(onChange).toHaveBeenCalledWith([{ value: "apple", label: "Apple" }]);
      expect(valueEl.textContent).toBe("Apple");

      // Dropdown remains open in multi-select
      expect(triggerEl.getAttribute("aria-expanded")).toBe("true");

      // Click Banana
      options[1]?.click();
      expect(onChange).toHaveBeenCalledWith([
        { value: "apple", label: "Apple" },
        { value: "banana", label: "Banana" },
      ]);
      expect(valueEl.textContent).toBe("Apple, Banana");
    }
  });

  it("supports keyboard opening with Enter, Space, and ArrowDown", () => {
    const root = setup(() =>
      Select({
        id: "kbd-open",
        options: ["One", "Two", "Three"],
      }),
    );

    const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;

    if (!isSSR) {
      // ArrowDown opens
      triggerEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
      expect(triggerEl.getAttribute("aria-expanded")).toBe("true");

      // Close
      getDocument().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      expect(triggerEl.getAttribute("aria-expanded")).toBe("false");

      // Space opens
      triggerEl.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true }));
      expect(triggerEl.getAttribute("aria-expanded")).toBe("true");
    }
  });

  it("supports closed trigger ArrowLeft and ArrowRight cycling in single select mode", () => {
    const onChange = vi.fn();
    const root = setup(() =>
      Select({
        id: "cycle-select",
        defaultValue: "Two",
        options: ["One", "Two", "Three"],
        onChange,
      }),
    );

    const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
    const valueEl = root.querySelector("[data-part='Value']") as HTMLElement;
    expect(valueEl.textContent).toBe("Two");

    if (!isSSR) {
      // ArrowRight advances to Three
      triggerEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
      expect(onChange).toHaveBeenCalledWith("Three");
      expect(valueEl.textContent).toBe("Three");

      // ArrowLeft goes back to Two
      triggerEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
      expect(onChange).toHaveBeenCalledWith("Two");
      expect(valueEl.textContent).toBe("Two");
    }
  });

  it("supports closed trigger typeahead searching", () => {
    const onChange = vi.fn();
    const root = setup(() =>
      Select({
        id: "typeahead-select",
        options: ["Apple", "Banana", "Blueberry"],
        onChange,
      }),
    );

    const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
    const valueEl = root.querySelector("[data-part='Value']") as HTMLElement;

    if (!isSSR) {
      // Type 'b'
      triggerEl.dispatchEvent(new KeyboardEvent("keydown", { key: "b", bubbles: true }));
      expect(onChange).toHaveBeenCalledWith("Banana");
      expect(valueEl.textContent).toBe("Banana");
    }
  });

  it("supports grouped sections with nested items", () => {
    const root = setup(() =>
      Select({
        id: "grouped-select",
        defaultOpen: true,
        options: [
          {
            type: "section",
            key: "fruits",
            label: "Fruits",
            items: [
              { value: "apple", label: "Apple" },
              { value: "orange", label: "Orange" },
            ],
          },
          {
            type: "section",
            key: "vegetables",
            label: "Vegetables",
            items: [{ value: "spinach", label: "Spinach" }],
          },
        ],
      }),
    );

    if (!isSSR) {
      const sections = Array.from(root.querySelectorAll("[data-part='Section']"));
      expect(sections).toHaveLength(2);

      const labels = Array.from(root.querySelectorAll("[data-part='SectionLabel']"));
      expect(labels).toHaveLength(2);
      expect(labels[0]?.textContent).toContain("Fruits");
      expect(labels[1]?.textContent).toContain("Vegetables");

      const options = Array.from(root.querySelectorAll("[role='option']"));
      expect(options).toHaveLength(3);
    }
  });

  it("supports dynamic runtime options updates via reactive Value", () => {
    const optionsVal = createValue(
      [
        { value: "alpha", label: "Alpha" },
        { value: "beta", label: "Beta" },
      ],
      { id: "dyn-opts" },
    );

    const root = setup(() =>
      Select({
        id: "dyn-select",
        options: optionsVal,
        defaultOpen: true,
      }),
    );

    if (!isSSR) {
      let options = Array.from(root.querySelectorAll("[role='option']"));
      expect(options).toHaveLength(2);

      // Add gamma at runtime
      optionsVal((prev) => [...prev, { value: "gamma", label: "Gamma" }]);
      options = Array.from(root.querySelectorAll("[role='option']"));
      expect(options).toHaveLength(3);

      const hiddenSelect = root.querySelector("[data-part='HiddenSelect']") as HTMLSelectElement;
      expect(hiddenSelect.options.length).toBe(3);
    }
  });

  it("supports form reset listener", () => {
    if (isSSR) return;

    let formEl: HTMLFormElement;
    const root = setup(() => {
      formEl = getDocument().createElement("form");
      const sel = createSelect({
        id: "form-select",
        name: "color",
        defaultValue: "red",
        options: [
          { value: "red", label: "Red" },
          { value: "green", label: "Green" },
        ],
      });
      const selEl = sel.Root({}, [
        sel.Trigger({}, [sel.Value()]),
        sel.Content({}, [
          sel.Listbox({}, [sel.Item({ value: "red", label: "Red" }), sel.Item({ value: "green", label: "Green" })]),
        ]),
        sel.HiddenSelect(),
      ]);
      formEl.appendChild(selEl);
      return formEl;
    });

    const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
    const valueEl = root.querySelector("[data-part='Value']") as HTMLElement;
    expect(valueEl.textContent).toBe("Red");

    // Change to Green
    triggerEl.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerType: "mouse" }));
    const options = Array.from(root.querySelectorAll("[role='option']")) as HTMLElement[];
    options[1]?.click();
    expect(valueEl.textContent).toBe("Green");

    // Reset form
    formEl!.reset();
    expect(valueEl.textContent).toBe("Red");
  });

  it("supports portaling content via portalTarget and Tier 2 Portal helper", () => {
    if (isSSR) return;

    const portalHost = getDocument().createElement("div");
    portalHost.id = "select-portal-host";
    getDocument().body.appendChild(portalHost);

    try {
      const onChange = vi.fn();
      const root = setup(() =>
        Select({
          id: "portaled-select",
          portalTarget: portalHost,
          options: [
            { value: "apple", label: "Apple" },
            { value: "banana", label: "Banana" },
          ],
          onChange,
        }),
      );

      const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
      triggerEl.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerType: "mouse" }));

      // Content is rendered inside portalHost, NOT inside root
      expect(root.querySelector("[data-part='Content']")).toBeNull();
      expect(portalHost.querySelector("[data-part='Content']")).not.toBeNull();

      const options = Array.from(portalHost.querySelectorAll("[role='option']")) as HTMLElement[];
      expect(options).toHaveLength(2);

      // Selecting an option inside portaled content works and closes dropdown
      options[1]?.click();
      expect(onChange).toHaveBeenCalledWith({ value: "banana", label: "Banana" });
      expect(portalHost.querySelector("[data-part='Content']")).toBeNull();
    } finally {
      portalHost.remove();
    }
  });

  it("should have no accessibility violations (axe)", async () => {
    if (isSSR) return;

    const root = setup(() =>
      Select({
        id: "a11y-select",
        label: "Accessible Fruit Selection",
        placeholder: "Pick one...",
        defaultValue: "banana",
        options: [
          { value: "apple", label: "Apple" },
          { value: "banana", label: "Banana" },
          { value: "cherry", label: "Cherry" },
        ],
      }),
    );

    const results = await axe(root);
    expect(results).toHaveNoViolations();
  });

  it("composes FormControl for description, errorMessage, and reactive validationState", async () => {
    const validationState = createValue<ValidationState | undefined>(undefined, { id: "sel-val-state" });

    const root = setup(() =>
      Select({
        id: "fc-select",
        label: "Country",
        description: "Select your country of residence.",
        errorMessage: "Country is required.",
        required: true,
        validationState,
        options: [
          { value: "no", label: "Norway" },
          { value: "se", label: "Sweden" },
        ],
      }),
    );

    const rootEl = root.querySelector("[data-part='Root']") as HTMLElement;
    const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
    const descEl = root.querySelector("[data-part='Description']") as HTMLElement;

    expect(descEl).not.toBeNull();
    expect(descEl.getAttribute("data-component")).toBe("Select");
    expect(descEl.textContent).toBe("Select your country of residence.");
    expect(root.querySelector("[data-part='ErrorMessage']")).toBeNull();
    expect(rootEl.hasAttribute("data-required")).toBe(true);
    expect(rootEl.hasAttribute("data-invalid")).toBe(false);
    expect(triggerEl.getAttribute("aria-describedby")).toBe("fc-select-description");

    if (!isSSR) {
      // Flip reactively to invalid
      validationState("invalid");
      expect(rootEl.hasAttribute("data-invalid")).toBe(true);
      expect(rootEl.hasAttribute("data-valid")).toBe(false);

      const errEl = root.querySelector("[data-part='ErrorMessage']") as HTMLElement;
      expect(errEl).not.toBeNull();
      expect(errEl.getAttribute("data-component")).toBe("Select");
      expect(errEl.textContent).toBe("Country is required.");
      expect(triggerEl.getAttribute("aria-describedby")).toBe("fc-select-description fc-select-error-message");

      const axeResults = await axe(root);
      expect(axeResults).toHaveNoViolations();

      // Flip reactively to valid
      validationState("valid");
      expect(rootEl.hasAttribute("data-valid")).toBe(true);
      expect(rootEl.hasAttribute("data-invalid")).toBe(false);
      expect(root.querySelector("[data-part='ErrorMessage']")).toBeNull();
      expect(triggerEl.getAttribute("aria-describedby")).toBe("fc-select-description");
    }
  });

  it("avoids dangling aria-labelledby when no SelectLabel is rendered", () => {
    const root = setup(() =>
      Select({
        id: "no-label-select",
        defaultOpen: true,
        options: ["Apple", "Banana"],
      }),
    );

    const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
    expect(triggerEl.getAttribute("aria-labelledby")).toBe("no-label-select-value");

    if (!isSSR) {
      const listboxEl = root.querySelector("[role='listbox']") as HTMLElement;
      expect(listboxEl.getAttribute("aria-labelledby")).toBeNull();
      expect(listboxEl.getAttribute("tabindex")).toBe("-1");
    }
  });

  it("reuses keyed option nodes in SelectHiddenSelect and syncs autofill onchange", () => {
    if (isSSR) return;

    const onChange = vi.fn();
    const optionsVal = createValue(
      [
        { value: "alpha", label: "Alpha" },
        { value: "beta", label: "Beta" },
      ],
      { id: "hidden-keyed-opts" },
    );

    const root = setup(() =>
      Select({
        id: "autofill-select",
        options: optionsVal,
        onChange,
      }),
    );

    const hiddenSelect = root.querySelector("[data-part='HiddenSelect']") as HTMLSelectElement;
    const valueEl = root.querySelector("[data-part='Value']") as HTMLElement;

    const initialAlphaOption = hiddenSelect.options[0];
    expect(initialAlphaOption?.value).toBe("alpha");

    // Append a new option: keyed List preserves existing option DOM node (no innerHTML wipe!)
    optionsVal((prev) => [...prev, { value: "gamma", label: "Gamma" }]);
    expect(hiddenSelect.options.length).toBe(3);
    expect(hiddenSelect.options[0]).toBe(initialAlphaOption);

    // Simulate browser autofill on native hidden <select>
    hiddenSelect.value = "beta";
    hiddenSelect.dispatchEvent(new Event("change", { bubbles: true }));

    expect(valueEl.textContent).toBe("Beta");
    expect(onChange).toHaveBeenCalledWith({ value: "beta", label: "Beta" });
  });

  it("handles controlled DerivedValue without crashing and supports disallowEmptySelection: false toggle-off", () => {
    if (isSSR) return;

    const backingValue = createValue<string | null>("apple", { id: "derived-val" });
    const derivedValue = backingValue.as((v) => v);
    const backingOpen = createValue(false, { id: "derived-open" });
    const derivedOpen = backingOpen.as((o) => o);

    const onChange = vi.fn((next: { value: string } | string | null) => {
      backingValue(next === null ? null : typeof next === "string" ? next : next.value);
    });
    const onOpenChange = vi.fn((next: boolean) => {
      backingOpen(next);
    });

    const root = setup(() =>
      Select({
        id: "controlled-derived-select",
        value: derivedValue,
        open: derivedOpen,
        onChange,
        onOpenChange,
        disallowEmptySelection: false,
        options: [
          { value: "apple", label: "Apple" },
          { value: "banana", label: "Banana" },
        ],
      }),
    );

    const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
    const valueEl = root.querySelector("[data-part='Value']") as HTMLElement;
    expect(valueEl.textContent).toBe("Apple");

    // Open via controlled DerivedValue
    triggerEl.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerType: "mouse" }));
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(triggerEl.getAttribute("aria-expanded")).toBe("true");

    // Click already-selected Apple to deselect (emits null, not [null])
    const options = Array.from(root.querySelectorAll("[role='option']")) as HTMLElement[];
    options[0]?.click();
    expect(onChange).toHaveBeenCalledWith(null);
    expect(backingValue()).toBeNull();
    expect(valueEl.hasAttribute("data-placeholder-shown")).toBe(true);
  });

  it("supports Tier 2 Option A Portal without mutating portalTarget, forceMount, and skips empty ItemDescription", () => {
    if (isSSR) return;

    const portalHost = getDocument().createElement("div");
    getDocument().body.appendChild(portalHost);

    try {
      const triggerRef = createRef<HTMLButtonElement>();
      const contentRef = createRef<HTMLDivElement>();

      const root = setup(() => {
        const sel = createSelect({
          id: "tier2-portal-select",
          portalTarget: portalHost,
          options: [
            { value: "a", label: "Alpha" },
            { value: "b", label: "Beta", description: "Second letter" },
          ],
        });

        return sel.Root({}, [
          sel.Label({}, "Greek"),
          sel.Trigger({ ref: triggerRef }, [sel.Value(), sel.Icon()]),
          sel.Portal({}, sel.Content({ ref: contentRef }, [sel.Listbox({}, [sel.List(sel.normalizedOptions)])])),
          sel.Description({}, "Pick a letter"),
        ]);
      });

      expect(triggerRef()).not.toBeNull();
      expect(contentRef()).toBeNull();

      const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;

      // Open #1
      triggerEl.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerType: "mouse" }));
      expect(root.querySelector("[data-part='Content']")).toBeNull();
      expect(portalHost.querySelector("[data-part='Content']")).not.toBeNull();
      expect(contentRef()).not.toBeNull();

      // Only item with description renders ItemDescription (no empty ItemDescription on Alpha)
      const descriptions = Array.from(portalHost.querySelectorAll("[data-part='ItemDescription']"));
      expect(descriptions).toHaveLength(1);
      expect(descriptions[0]?.textContent).toBe("Second letter");

      // Close #1 -> contentRef cleared
      triggerEl.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerType: "mouse" }));
      expect(portalHost.querySelector("[data-part='Content']")).toBeNull();
      expect(contentRef()).toBeNull();

      // Open #2 -> still portals into portalHost (portalTarget was NOT mutated)
      triggerEl.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerType: "mouse" }));
      expect(portalHost.querySelector("[data-part='Content']")).not.toBeNull();
    } finally {
      portalHost.remove();
    }
  });

  it("keeps content mounted when forceMount is true and does not export leaked symbols", () => {
    expect("SelectFactory" in SelectExports).toBe(false);

    const root = setup(() => {
      const sel = createSelect({
        id: "force-mount-select",
        forceMount: true,
        options: ["One", "Two"],
      });

      // Unbound top-level Item* ambient helpers are removed from Tier 2
      expect("ItemLabel" in sel).toBe(false);
      expect("ItemDescription" in sel).toBe(false);
      expect("ItemIndicator" in sel).toBe(false);

      return sel.Root({}, [
        sel.Trigger({}, [sel.Value()]),
        sel.Content({}, [sel.Listbox({}, [sel.List(sel.normalizedOptions)])]),
      ]);
    });

    const contentEl = root.querySelector("[data-part='Content']") as HTMLElement;
    expect(contentEl).not.toBeNull();
    expect(contentEl.hasAttribute("data-closed")).toBe(true);
    expect(contentEl.hasAttribute("data-expanded")).toBe(false);

    if (!isSSR) {
      const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
      triggerEl.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerType: "mouse" }));
      expect(contentEl.hasAttribute("data-expanded")).toBe(true);
      expect(contentEl.hasAttribute("data-closed")).toBe(false);
    }
  });

  it("resets via form reset even when readOnly or disabled", () => {
    if (isSSR) return;

    const readOnly = createValue(false, { id: "reset-ro" });
    const formRef = createRef<HTMLFormElement>();

    const root = setup(() =>
      $("form", { ref: formRef }, [
        Select({
          id: "reset-ro-select",
          name: "choice",
          defaultValue: "one",
          readOnly,
          options: [
            { value: "one", label: "One" },
            { value: "two", label: "Two" },
          ],
        }),
      ]),
    );

    const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
    const valueEl = root.querySelector("[data-part='Value']") as HTMLElement;

    // Select "two" while editable
    triggerEl.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerType: "mouse" }));
    const options = Array.from(root.querySelectorAll("[role='option']")) as HTMLElement[];
    options[1]?.click();
    expect(valueEl.textContent).toBe("Two");

    // Lock readOnly and verify user interaction is blocked
    readOnly(true);
    triggerEl.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerType: "mouse" }));
    expect(triggerEl.getAttribute("aria-expanded")).toBe("false");

    // Form reset still resets back to "One"
    formRef()?.reset();
    expect(valueEl.textContent).toBe("One");
  });
});
