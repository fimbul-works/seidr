import {
  createComponent,
  createRef,
  createValue,
  isValue,
  mount,
  type ReactiveValue,
  type SeidrChild,
  unwrapValue,
} from "@fimbul-works/seidr";
import { describeDualMode } from "@fimbul-works/seidr/testing";
import { axe } from "vi-axe";
import { afterEach, expect, it, vi } from "vitest";
import type { ValidationState } from "../form-control/types.js";
import { Combobox, type ComboboxInstance, createCombobox } from "./index.js";

describeDualMode("Combobox", ({ getDocument, isSSR }) => {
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
      Combobox({
        id: "fruit-cb",
        label: "Favorite Fruit",
        placeholder: "Type to search...",
        options: [
          { value: "apple", label: "Apple" },
          { value: "banana", label: "Banana" },
          { value: "cherry", label: "Cherry" },
        ],
      }),
    );

    const rootEl = root.querySelector("[data-part='Root']") as HTMLElement;
    expect(rootEl).not.toBeNull();
    expect(rootEl.getAttribute("data-component")).toBe("Combobox");
    expect(rootEl.getAttribute("role")).toBe("group");
    expect(rootEl.hasAttribute("data-closed")).toBe(true);

    const labelEl = root.querySelector("[data-part='Label']") as HTMLElement;
    expect(labelEl).not.toBeNull();
    expect(labelEl.textContent).toBe("Favorite Fruit");
    expect(labelEl.id).toBe("fruit-cb-label");
    expect(labelEl.getAttribute("for")).toBe("fruit-cb-input");

    const controlEl = root.querySelector("[data-part='Control']") as HTMLElement;
    expect(controlEl).not.toBeNull();
    expect(controlEl.getAttribute("data-component")).toBe("Combobox");

    const inputEl = root.querySelector("[data-part='Input']") as HTMLInputElement;
    expect(inputEl).not.toBeNull();
    expect(inputEl.getAttribute("role")).toBe("combobox");
    expect(inputEl.getAttribute("aria-haspopup")).toBe("listbox");
    expect(inputEl.getAttribute("aria-autocomplete")).toBe("list");
    expect(inputEl.getAttribute("aria-expanded")).toBe("false");
    expect(inputEl.getAttribute("aria-labelledby")).toBe("fruit-cb-label");
    expect(inputEl.getAttribute("aria-describedby")).toBeNull();
    expect(inputEl.getAttribute("autocomplete")).toBe("off");
    expect(inputEl.getAttribute("autocorrect")).toBe("off");
    expect(String(inputEl.getAttribute("spellcheck"))).toBe("false");
    expect(inputEl.getAttribute("placeholder")).toBe("Type to search...");
    expect(inputEl.id).toBe("fruit-cb-input");

    const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
    expect(triggerEl).not.toBeNull();
    expect(triggerEl.tagName.toLowerCase()).toBe("button");
    expect(String(triggerEl.getAttribute("tabindex"))).toBe("-1");

    const hiddenSelect = root.querySelector("[data-part='HiddenSelect']") as HTMLSelectElement;
    expect(hiddenSelect).not.toBeNull();
    expect(hiddenSelect.getAttribute("aria-hidden")).toBe("true");
    expect(String(hiddenSelect.getAttribute("tabindex"))).toBe("-1");
    if (!isSSR) {
      expect(hiddenSelect.value).toBe("");
    }
  });

  it("integrates FormControl for description, errorMessage, validationState, and ARIA linkage without crashing", () => {
    let validationState: ReturnType<typeof createValue<ValidationState | undefined>> | undefined;

    const root = setup(() => {
      validationState = createValue<ValidationState | undefined>(undefined);
      return Combobox({
        id: "fc-cb",
        label: "Country",
        description: "Choose your country of residence.",
        errorMessage: "Country is required.",
        validationState,
        required: true,
        options: [
          { value: "dk", label: "Denmark" },
          { value: "se", label: "Sweden" },
        ],
      });
    });

    const rootEl = root.querySelector("[data-part='Root']") as HTMLElement;
    const inputEl = root.querySelector("[data-part='Input']") as HTMLInputElement;
    const descEl = root.querySelector("[data-part='Description']") as HTMLElement;

    expect(descEl).not.toBeNull();
    expect(descEl.getAttribute("data-component")).toBe("Combobox");
    expect(descEl.textContent).toBe("Choose your country of residence.");
    expect(root.querySelector("[data-part='ErrorMessage']")).toBeNull();
    expect(inputEl.getAttribute("aria-describedby")).toBe("fc-cb-description");
    expect(inputEl.getAttribute("aria-required")).toBe("true");
    expect(rootEl.hasAttribute("data-required")).toBe(true);

    if (!isSSR) {
      validationState?.("invalid");
      const errEl = root.querySelector("[data-part='ErrorMessage']") as HTMLElement;
      expect(errEl).not.toBeNull();
      expect(errEl.getAttribute("data-component")).toBe("Combobox");
      expect(errEl.textContent).toBe("Country is required.");
      expect(rootEl.hasAttribute("data-invalid")).toBe(true);
      expect(inputEl.getAttribute("aria-invalid")).toBe("true");
      expect(inputEl.getAttribute("aria-describedby")).toBe("fc-cb-description fc-cb-error-message");

      validationState?.("valid");
      expect(root.querySelector("[data-part='ErrorMessage']")).toBeNull();
      expect(rootEl.hasAttribute("data-valid")).toBe(true);
      expect(inputEl.getAttribute("aria-invalid")).toBeNull();
      expect(inputEl.getAttribute("aria-describedby")).toBe("fc-cb-description");
    }
  });

  it("supports fine-grained composition via createCombobox (Tier 2)", () => {
    const root = setup(() => {
      const cb = createCombobox({
        id: "custom-cb",
        defaultValue: "item-2",
        options: [
          { value: "item-1", label: "Item 1" },
          { value: "item-2", label: "Item 2" },
        ],
      });

      const item1 = cb.createItem({ value: "item-1" });
      const item2 = cb.createItem({ value: "item-2" });

      return cb.Root({}, [
        cb.Label({}, "Custom Combobox"),
        cb.Control({}, [cb.Input(), cb.Trigger({}, [cb.Icon({}, "▼")])]),
        cb.Content({}, [
          cb.Listbox({}, [
            item1.Root({}, [item1.Label({}, "Item 1")]),
            item2.Root({}, [item2.Label({}, "Item 2"), item2.Indicator({}, "✓")]),
          ]),
        ]),
        cb.HiddenSelect(),
      ]);
    });

    const rootEl = root.querySelector("[data-part='Root']");
    expect(rootEl).not.toBeNull();
    expect(rootEl?.getAttribute("data-component")).toBe("Combobox");

    const inputEl = root.querySelector("[data-part='Input']") as HTMLInputElement;
    expect(inputEl).not.toBeNull();
    expect(inputEl.value).toBe("Item 2");
  });

  it("typing into input filters options dynamically and opens dropdown", () => {
    if (isSSR) return;

    const root = setup(() =>
      Combobox({
        id: "search-fruits",
        options: [
          { value: "apple", label: "Apple" },
          { value: "banana", label: "Banana" },
          { value: "avocado", label: "Avocado" },
        ],
      }),
    );

    const inputEl = root.querySelector("[data-part='Input']") as HTMLInputElement;
    expect(inputEl).not.toBeNull();

    // Initially closed
    expect(root.querySelector("[data-part='Content']")).toBeNull();

    // Type "av"
    inputEl.value = "av";
    inputEl.dispatchEvent(new Event("input", { bubbles: true }));

    // Dropdown is now open
    const contentEl = root.querySelector("[data-part='Content']") as HTMLElement;
    expect(contentEl).not.toBeNull();
    expect(inputEl.getAttribute("aria-expanded")).toBe("true");

    // Only Avocado should be visible in the listbox
    const items = root.querySelectorAll("[data-part='Item']");
    expect(items.length).toBe(1);
    expect(items[0]?.textContent).toContain("Avocado");
  });

  it("does not render empty ItemDescription when option has no description", () => {
    if (isSSR) return;

    const root = setup(() =>
      Combobox({
        id: "desc-cb",
        options: [
          { value: "plain", label: "Plain Option" },
          { value: "detailed", label: "Detailed Option", description: "Extra context" },
        ],
      }),
    );

    const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
    triggerEl.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, cancelable: true }));

    const items = root.querySelectorAll("[data-part='Item']");
    expect(items.length).toBe(2);
    expect(items[0]?.querySelector("[data-part='ItemDescription']")).toBeNull();
    expect(items[1]?.querySelector("[data-part='ItemDescription']")?.textContent).toBe("Extra context");
  });

  it("clicking trigger button opens dropdown showing all options", () => {
    if (isSSR) return;

    const root = setup(() =>
      Combobox({
        id: "trigger-cb",
        options: [
          { value: "apple", label: "Apple" },
          { value: "banana", label: "Banana" },
          { value: "cherry", label: "Cherry" },
        ],
      }),
    );

    const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
    const inputEl = root.querySelector("[data-part='Input']") as HTMLInputElement;

    triggerEl.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, cancelable: true }));
    triggerEl.dispatchEvent(new MouseEvent("click", { bubbles: true }));

    const contentEl = root.querySelector("[data-part='Content']") as HTMLElement;
    expect(contentEl).not.toBeNull();
    expect(inputEl.getAttribute("aria-expanded")).toBe("true");

    const items = root.querySelectorAll("[data-part='Item']");
    expect(items.length).toBe(3);
  });

  it("uses virtual focus so keyboard navigation never steals DOM focus from input and updates aria-activedescendant", () => {
    if (isSSR) return;

    const onChange = vi.fn();
    const root = setup(() =>
      Combobox({
        id: "vfocus-cb",
        onChange,
        options: [
          { value: "apple", label: "Apple" },
          { value: "banana", label: "Banana" },
          { value: "cherry", label: "Cherry" },
        ],
      }),
    );

    const inputEl = root.querySelector("[data-part='Input']") as HTMLInputElement;
    inputEl.focus();
    expect(getDocument().activeElement).toBe(inputEl);

    // ArrowDown opens and highlights first item without stealing focus
    inputEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    const items = root.querySelectorAll<HTMLElement>("[data-part='Item']");
    expect(items.length).toBe(3);
    expect(getDocument().activeElement).toBe(inputEl);
    expect(items[0]?.getAttribute("tabindex")).toBeNull();
    expect(inputEl.getAttribute("aria-activedescendant")).toBe(items[0]?.id);

    // ArrowDown highlights second item while keeping DOM focus on input
    inputEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    expect(getDocument().activeElement).toBe(inputEl);
    expect(inputEl.getAttribute("aria-activedescendant")).toBe(items[1]?.id);

    // ArrowUp moves highlight back to first item while keeping DOM focus on input
    inputEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    expect(getDocument().activeElement).toBe(inputEl);
    expect(inputEl.getAttribute("aria-activedescendant")).toBe(items[0]?.id);

    // Enter selects highlighted item and closes, clearing aria-activedescendant
    inputEl.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    expect(onChange).toHaveBeenCalledWith("apple");
    expect(inputEl.getAttribute("aria-activedescendant")).toBeNull();
    expect(getDocument().activeElement).toBe(inputEl);
  });

  it("handles read-only DerivedValue for controlled open, inputValue, and value without crashing", () => {
    if (isSSR) return;

    const openSource = createValue(false);
    const inputSource = createValue("");
    const valueSource = createValue<string | null>(null);

    const derivedOpen = openSource.as((v) => v);
    const derivedInput = inputSource.as((v) => v);
    const derivedValue = valueSource.as((v) => v);

    const onOpenChange = vi.fn((next: boolean) => openSource(next));
    const onInputChange = vi.fn((next: string) => inputSource(next));
    const onChange = vi.fn((next: string | null) => valueSource(next));

    const root = setup(() =>
      Combobox({
        id: "controlled-cb",
        open: derivedOpen,
        onOpenChange,
        inputValue: derivedInput,
        onInputChange,
        value: derivedValue,
        onChange,
        options: [
          { value: "apple", label: "Apple" },
          { value: "banana", label: "Banana" },
        ],
      }),
    );

    const inputEl = root.querySelector("[data-part='Input']") as HTMLInputElement;
    const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;

    // Trigger open via controlled DerivedValue without throwing
    triggerEl.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, cancelable: true }));
    expect(onOpenChange).toHaveBeenCalledWith(true, "manual");
    expect(root.querySelector("[data-part='Content']")).not.toBeNull();

    // Type into input via controlled DerivedValue without throwing
    inputEl.value = "ban";
    inputEl.dispatchEvent(new Event("input", { bubbles: true }));
    expect(onInputChange).toHaveBeenCalledWith("ban");
    expect(inputSource()).toBe("ban");

    // Select item via controlled DerivedValue without throwing
    const items = root.querySelectorAll<HTMLElement>("[data-part='Item']");
    expect(items.length).toBe(1);
    items[0]?.click();
    expect(onChange).toHaveBeenCalledWith("banana");
    expect(valueSource()).toBe("banana");
    expect(inputEl.value).toBe("Banana");
    expect(openSource()).toBe(false);
  });

  it("keyboard navigation with ArrowDown and Enter selects item", () => {
    if (isSSR) return;

    const onChange = vi.fn();
    const root = setup(() =>
      Combobox({
        id: "keyboard-cb",
        onChange,
        options: [
          { value: "apple", label: "Apple" },
          { value: "banana", label: "Banana" },
        ],
      }),
    );

    const inputEl = root.querySelector("[data-part='Input']") as HTMLInputElement;

    // ArrowDown while closed opens menu
    inputEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    expect(root.querySelector("[data-part='Content']")).not.toBeNull();

    // ArrowDown highlights banana
    inputEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));

    // Enter selects banana
    inputEl.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));

    expect(onChange).toHaveBeenCalledWith("banana");
    expect(inputEl.value).toBe("Banana");
    // Menu closes after selection
    expect(root.querySelector("[data-part='Content']")).toBeNull();
  });

  it("closing with Escape key resets input value to active selection", () => {
    if (isSSR) return;

    const root = setup(() =>
      Combobox({
        id: "escape-cb",
        defaultValue: "apple",
        options: [
          { value: "apple", label: "Apple" },
          { value: "banana", label: "Banana" },
        ],
      }),
    );

    const inputEl = root.querySelector("[data-part='Input']") as HTMLInputElement;
    expect(inputEl.value).toBe("Apple");

    // Type "xyz"
    inputEl.value = "xyz";
    inputEl.dispatchEvent(new Event("input", { bubbles: true }));
    expect(root.querySelector("[data-part='Content']")).toBeNull(); // no matches

    // Open and press Escape
    inputEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    inputEl.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));

    // Reverted to "Apple"
    expect(inputEl.value).toBe("Apple");
  });

  it("supports multi-selection and backspace removal", () => {
    if (isSSR) return;

    const onChange = vi.fn();
    const root = setup(() =>
      Combobox({
        id: "multi-cb",
        multiple: true,
        defaultValue: ["apple"],
        onChange,
        options: [
          { value: "apple", label: "Apple" },
          { value: "banana", label: "Banana" },
          { value: "cherry", label: "Cherry" },
        ],
      }),
    );

    const inputEl = root.querySelector("[data-part='Input']") as HTMLInputElement;
    expect(inputEl.value).toBe("");

    // Open dropdown and select banana
    inputEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    inputEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    inputEl.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));

    expect(onChange).toHaveBeenCalledWith(["apple", "banana"]);

    // Backspace on empty input removes last selection
    inputEl.dispatchEvent(new KeyboardEvent("keydown", { key: "Backspace", bubbles: true }));
    expect(onChange).toHaveBeenCalledWith(["apple"]);
  });

  it("supports reactive dynamic option lists at runtime", () => {
    if (isSSR) return;

    const dynamicOptions = createValue([
      { value: "cat", label: "Cat" },
      { value: "dog", label: "Dog" },
    ]);

    const root = setup(() =>
      Combobox({
        id: "dyn-cb",
        options: dynamicOptions,
      }),
    );

    const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
    triggerEl.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, cancelable: true }));
    triggerEl.dispatchEvent(new MouseEvent("click", { bubbles: true }));

    let items = root.querySelectorAll("[data-part='Item']");
    expect(items.length).toBe(2);

    // Add bird
    dynamicOptions((prev) => [...prev, { value: "bird", label: "Bird" }]);

    items = root.querySelectorAll("[data-part='Item']");
    expect(items.length).toBe(3);
    expect(items[2]?.textContent).toContain("Bird");
  });

  it("supports grouped sections with Section and SectionLabel", () => {
    const root = setup(() =>
      Combobox({
        id: "grouped-cb",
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
            key: "veggies",
            label: "Vegetables",
            items: [{ value: "carrot", label: "Carrot" }],
          },
        ],
      }),
    );

    if (!isSSR) {
      const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
      triggerEl.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, cancelable: true }));
      triggerEl.dispatchEvent(new MouseEvent("click", { bubbles: true }));

      const sections = root.querySelectorAll("[data-part='Section']");
      expect(sections.length).toBe(2);

      const sectionLabels = root.querySelectorAll("[data-part='SectionLabel']");
      expect(sectionLabels.length).toBe(2);
      expect(sectionLabels[0]?.textContent).toBe("Fruits");
      expect(sectionLabels[1]?.textContent).toBe("Vegetables");
    }
  });

  it("supports form reset listener (including while readOnly)", () => {
    if (isSSR) return;

    let cbInstance: ComboboxInstance<any> | undefined;
    const readOnly = createValue(false);
    const form = getDocument().createElement("form");
    getDocument().body.appendChild(form);

    target = getDocument().createElement("div");
    form.appendChild(target);

    const App = createComponent(() => {
      cbInstance = createCombobox({
        id: "form-cb",
        defaultValue: "initial-val",
        readOnly,
        options: [
          { value: "initial-val", label: "Initial Value" },
          { value: "other-val", label: "Other Value" },
        ],
      });

      return cbInstance.Root({}, [
        cbInstance.Control({}, [cbInstance.Input(), cbInstance.Trigger()]),
        cbInstance.HiddenSelect(),
      ]);
    });

    unmount = mount(App, target);

    const inputEl = form.querySelector("[data-part='Input']") as HTMLInputElement;
    expect(inputEl.value).toBe("Initial Value");

    // Select other value
    cbInstance?.listbox.toggleOrSelect("other-val");
    expect(inputEl.value).toBe("Other Value");

    // Lock readOnly and reset form: reset must bypass readOnly interaction guard
    readOnly(true);
    form.reset();

    expect(inputEl.value).toBe("Initial Value");
    expect(unwrapValue(cbInstance?.selectedOptions)?.[0]?.value).toBe("initial-val");

    form.remove();
  });

  it("syncs ComboboxHiddenSelect options and autofill changes", () => {
    if (isSSR) return;

    const onChange = vi.fn();
    const root = setup(() =>
      Combobox({
        id: "hidden-select-cb",
        name: "fruit",
        onChange,
        options: [
          { value: "apple", label: "Apple" },
          { value: "banana", label: "Banana" },
        ],
      }),
    );

    const selectEl = root.querySelector("[data-part='HiddenSelect']") as HTMLSelectElement;
    const inputEl = root.querySelector("[data-part='Input']") as HTMLInputElement;

    // Empty option + 2 items
    expect(selectEl.options.length).toBe(3);
    expect(selectEl.value).toBe("");

    // Simulate browser autofill on the hidden select
    selectEl.value = "banana";
    selectEl.dispatchEvent(new Event("change", { bubbles: true }));

    expect(onChange).toHaveBeenCalledWith("banana");
    expect(inputEl.value).toBe("Banana");
  });

  it("supports Option A portaling via portalTarget and Tier-2 Portal without double-portaling or mutation", () => {
    if (isSSR) return;

    const portalHost = getDocument().createElement("div");
    portalHost.id = "cb-portal-host";
    getDocument().body.appendChild(portalHost);

    try {
      const onChange = vi.fn();
      const root = setup(() =>
        Combobox({
          id: "portaled-cb",
          portalTarget: portalHost,
          onChange,
          options: [
            { value: "apple", label: "Apple" },
            { value: "banana", label: "Banana" },
          ],
        }),
      );

      const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
      triggerEl.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, cancelable: true }));
      triggerEl.dispatchEvent(new MouseEvent("click", { bubbles: true }));

      expect(root.querySelector("[data-part='Content']")).toBeNull();
      expect(portalHost.querySelectorAll("[data-part='Content']").length).toBe(1);

      const items = portalHost.querySelectorAll("[data-part='Item']");
      expect(items.length).toBe(2);

      (items[0] as HTMLElement).click();
      expect(onChange).toHaveBeenCalledWith("apple");
      expect(portalHost.querySelector("[data-part='Content']")).toBeNull();

      // Re-open to verify portalTarget was NOT mutated/cleared
      triggerEl.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, cancelable: true }));
      expect(portalHost.querySelectorAll("[data-part='Content']").length).toBe(1);
    } finally {
      portalHost.remove();
    }
  });

  it("forwards user refs cleanly on Input and Content", () => {
    if (isSSR) return;

    const inputRef = createRef<HTMLInputElement>();
    const contentRef = createRef<HTMLDivElement>();

    const root = setup(() =>
      Combobox({
        id: "ref-cb",
        defaultOpen: true,
        inputProps: { ref: inputRef },
        contentProps: { ref: contentRef },
        options: [{ value: "a", label: "Alpha" }],
      }),
    );

    expect(root.querySelector("[data-part='Content']")).not.toBeNull();
    expect(inputRef()).toBe(root.querySelector("[data-part='Input']"));
    expect(contentRef()).toBe(root.querySelector("[data-part='Content']"));

    unmount();
    expect(inputRef()).toBeNull();
    expect(contentRef()).toBeNull();
  });

  it("passes axe accessibility checks", async () => {
    if (isSSR) return;

    const root = setup(() =>
      Combobox({
        id: "a11y-cb",
        label: "Accessible Combobox",
        description: "Pick an option.",
        options: [
          { value: "1", label: "Option 1" },
          { value: "2", label: "Option 2" },
        ],
      }),
    );

    expect(await axe(root)).toHaveNoViolations();
  });

  it("supports static controlled value in single and multiple modes without throwing", () => {
    const singleRoot = setup(() =>
      Combobox({
        id: "static-single-cb",
        value: "apple",
        options: [
          { value: "apple", label: "Apple" },
          { value: "banana", label: "Banana" },
          { value: "cherry", label: "Cherry" },
        ],
      }),
    );

    const singleInput = singleRoot.querySelector("[data-part='Input']") as HTMLInputElement;
    expect(singleInput.value).toBe("Apple");
    unmount();
    target.remove();

    let multiInst!: ComboboxInstance<any>;
    setup(() => {
      multiInst = createCombobox({
        id: "static-multi-cb",
        multiple: true,
        value: ["apple", "cherry"],
        options: [
          { value: "apple", label: "Apple" },
          { value: "banana", label: "Banana" },
          { value: "cherry", label: "Cherry" },
        ],
      });
      return multiInst.Root({}, [multiInst.Control({}, multiInst.Input({}))]);
    });

    expect(unwrapValue(multiInst.selectedOptions).map((o) => o.value)).toEqual(["apple", "cherry"]);
  });

  it("updates selection when controlled by a reactive Value", () => {
    let val!: ReturnType<typeof createValue<string | null>>;
    let inst!: ComboboxInstance<any>;

    setup(() => {
      val = createValue<string | null>("apple");
      inst = createCombobox({
        id: "reactive-cb",
        value: val as ReactiveValue<string | null>,
        options: [
          { value: "apple", label: "Apple" },
          { value: "banana", label: "Banana" },
        ],
      });
      return inst.Root({}, [inst.Control({}, inst.Input({}))]);
    });

    expect(unwrapValue(inst.selectedOptions).map((o) => o.value)).toEqual(["apple"]);

    if (!isSSR) {
      val("banana");
      expect(unwrapValue(inst.selectedOptions).map((o) => o.value)).toEqual(["banana"]);
    }
  });

  it("keeps static options, inputValue, and open unwrapped while writable Values remain read-only derived", () => {
    let staticInst!: ComboboxInstance;
    let writableInst!: ComboboxInstance;
    const optsVal = createValue([{ value: "a", label: "A" }]);
    const inputVal = createValue("a");
    const openVal = createValue(true);

    const App = createComponent(() => {
      staticInst = createCombobox({
        id: "static-cb",
        options: [{ value: "a", label: "A" }],
        inputValue: "a",
        open: true,
      });
      writableInst = createCombobox({
        id: "writable-cb",
        options: optsVal,
        inputValue: inputVal,
        open: openVal,
      });
      return staticInst.Root({}, [staticInst.Control({}, staticInst.Input({})), staticInst.HiddenSelect({})]);
    });

    target = getDocument().createElement("div");
    getDocument().body.appendChild(target);
    unmount = mount(App, target);

    expect(isValue(staticInst.allOptions)).toBe(false);
    expect(isValue(staticInst.inputValue)).toBe(false);
    expect(isValue(staticInst.isOpen)).toBe(false);
    expect(staticInst.inputValue).toBe("a");
    expect(staticInst.isOpen).toBe(true);

    expect(isValue(writableInst.allOptions) && writableInst.allOptions.isDerived).toBe(true);
    expect(isValue(writableInst.inputValue) && writableInst.inputValue.isDerived).toBe(true);
    expect(isValue(writableInst.isOpen) && writableInst.isOpen.isDerived).toBe(true);
  });

  it("syncs input.value immediately on external controlled value changes and clears", () => {
    if (isSSR) return;

    const val = createValue<string | null>("apple");
    let blockChange = false;
    const onChange = vi.fn((next: unknown) => {
      if (blockChange) return;
      val(next == null ? null : String(next));
    });

    const root = setup(() =>
      Combobox({
        id: "ctrl-sync-cb",
        value: val,
        onChange,
        options: [
          { value: "apple", label: "Apple" },
          { value: "banana", label: "Banana" },
          { value: "mango", label: "Mango" },
        ],
      }),
    );

    const input = root.querySelector("[data-part='Input']") as HTMLInputElement;
    expect(input.value).toBe("Apple");

    // Simulate user typing before external controlled update
    input.value = "ban";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    expect(input.value).toBe("ban");

    // 1. External controlled value("mango") immediately updates input text
    val("mango");
    expect(input.value).toBe("Mango");

    // 2. External controlled value(null) immediately clears input text even when onChange blocks user changes
    blockChange = true;
    val(null);
    expect(input.value).toBe("");
  });

  it("reverts input.value and dropdown selection state when onChange rejects user selection", () => {
    if (isSSR) return;

    const val = createValue<string | null>("apple");
    const onChange = vi.fn(); // intentionally ignores updates

    const root = setup(() =>
      Combobox({
        id: "ctrl-reject-cb",
        value: val,
        indicator: "✓",
        onChange,
        options: [
          { value: "apple", label: "Apple" },
          { value: "mango", label: "Mango" },
        ],
      }),
    );

    const input = root.querySelector("[data-part='Input']") as HTMLInputElement;
    const trigger = root.querySelector("[data-part='Trigger']") as HTMLButtonElement;
    const openDropdown = () => {
      if (!root.querySelector("[data-part='Content']")) {
        trigger.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, cancelable: true }));
        trigger.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      }
    };
    const expectItemStates = (expectedKey: string | null) => {
      const items = Array.from(root.querySelectorAll<HTMLElement>("[data-part='Item']"));
      expect(items.length).toBe(2);
      for (const el of items) {
        const key = el.getAttribute("data-key");
        const isSel = key === expectedKey;
        expect(el.getAttribute("aria-selected")).toBe(isSel ? "true" : "false");
        expect(el.hasAttribute("data-selected")).toBe(isSel);
        expect(Boolean(el.querySelector("[data-part='ItemIndicator']"))).toBe(isSel);
      }
    };

    expect(input.value).toBe("Apple");

    // Open via trigger so all options are shown (not filtered to "Apple")
    openDropdown();
    expectItemStates("apple");

    // 1. Click Mango while controlled parent rejects the change
    const mango = Array.from(root.querySelectorAll<HTMLElement>("[data-part='Item']")).find((el) =>
      el.textContent?.includes("Mango"),
    )!;
    mango.click();

    expect(onChange).toHaveBeenCalledWith("mango");
    expect(val()).toBe("apple");
    expect(input.value).toBe("Apple");

    // Reopen dropdown and verify Apple stays selected (with indicator) and Mango is unselected
    openDropdown();
    expectItemStates("apple");

    // 2. Click Apple to deselect while controlled parent rejects the change
    const apple = Array.from(root.querySelectorAll<HTMLElement>("[data-part='Item']")).find((el) =>
      el.textContent?.includes("Apple"),
    )!;
    apple.click();

    expect(onChange).toHaveBeenCalledWith(null);
    expect(val()).toBe("apple");
    expect(input.value).toBe("Apple");

    // Reopen dropdown and verify Apple stays selected (with indicator) and Mango is unselected
    openDropdown();
    expectItemStates("apple");
  });

  it("preserves input.value when controlled value is cleared with noResetInputOnBlur", () => {
    if (isSSR) return;

    const val = createValue<string | null>("apple");

    const root = setup(() =>
      Combobox({
        id: "ctrl-no-reset-cb",
        value: val,
        noResetInputOnBlur: true,
        options: [
          { value: "apple", label: "Apple" },
          { value: "mango", label: "Mango" },
        ],
      }),
    );

    const input = root.querySelector("[data-part='Input']") as HTMLInputElement;
    input.value = "search query";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    expect(input.value).toBe("search query");

    val(null);
    expect(input.value).toBe("search query");
  });

  it("clears selected value and text input when the selected option is removed from reactive options", () => {
    if (isSSR) return;

    const opts = createValue([
      { value: "rust", label: "Rust" },
      { value: "ts", label: "TypeScript" },
      { value: "zig", label: "Zig" },
    ]);
    const onChange = vi.fn();

    const root = setup(() =>
      Combobox({
        id: "prune-removed-cb",
        defaultValue: "zig",
        onChange,
        options: opts,
      }),
    );

    const input = root.querySelector("[data-part='Input']") as HTMLInputElement;
    expect(input.value).toBe("Zig");

    opts([
      { value: "rust", label: "Rust" },
      { value: "ts", label: "TypeScript" },
    ]);

    expect(onChange).toHaveBeenCalledWith(null);
    expect(input.value).toBe("");
  });
});
