import { $, createComponent, createRef, createValue, mount, type SeidrChild } from "@fimbul-works/seidr";
import { describeDualMode } from "@fimbul-works/seidr/testing";
import { axe } from "vi-axe";
import { afterEach, expect, it, vi } from "vitest";
import type { ValidationState } from "../form-control/types.js";
import { createSegmentedControl, SegmentedControl } from "./index.js";
import { SegmentedControlIndicator } from "./segmented-control-indicator.js";
import { SegmentedControlItem } from "./segmented-control-item.js";
import { SegmentedControlItemInput } from "./segmented-control-item-input.js";
import { SegmentedControlRoot } from "./segmented-control-root.js";
import type { SegmentedControlItemDescriptor } from "./types.js";

describeDualMode("SegmentedControl", ({ getDocument, isSSR }) => {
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

  it("should generate default ids and WAI-ARIA attributes", () => {
    const root = setup(() => {
      const sc = createSegmentedControl();
      return sc.Root({}, [
        sc.Label({}, "View Mode"),
        sc.Indicator({}),
        sc.Item({ value: "day", label: "Day" }),
        sc.Item({ value: "week", label: "Week" }),
      ]);
    });

    const radiogroup = root.querySelector("[role='radiogroup']") as HTMLElement;
    const items = root.querySelectorAll("[role='group']");
    const inputs = root.querySelectorAll("input") as NodeListOf<HTMLInputElement>;
    const indicator = root.querySelector("[role='presentation']") as HTMLElement;
    const label = root.querySelector(`#${radiogroup.id}-label`) as HTMLElement;

    expect(radiogroup).not.toBeNull();
    expect(items.length).toBe(2);
    expect(inputs.length).toBe(2);
    expect(indicator).not.toBeNull();
    expect(label).not.toBeNull();

    // Semantic data-component and data-part annotations
    expect(radiogroup.getAttribute("data-component")).toBe("SegmentedControl");
    expect(radiogroup.getAttribute("data-part")).toBe("Root");
    expect(indicator.getAttribute("data-component")).toBe("SegmentedControl");
    expect(indicator.getAttribute("data-part")).toBe("Indicator");
    expect(items[0]?.getAttribute("data-component")).toBe("SegmentedControl");
    expect(items[0]?.getAttribute("data-part")).toBe("Item");
    expect(inputs[0]?.getAttribute("data-component")).toBe("SegmentedControl");
    expect(inputs[0]?.getAttribute("data-part")).toBe("ItemInput");
    expect(label.getAttribute("data-component")).toBe("SegmentedControl");
    expect(label.getAttribute("data-part")).toBe("Label");

    // Default orientation is horizontal
    expect(radiogroup.getAttribute("aria-orientation")).toBe("horizontal");
    expect(indicator.getAttribute("data-orientation")).toBe("horizontal");
    expect(radiogroup.getAttribute("aria-labelledby")).toBe(label.id);

    expect(inputs[0]?.value).toBe("day");
    expect(inputs[1]?.value).toBe("week");
  });

  it("should pass axe accessibility checks", async () => {
    if (isSSR) return; // Axe requires full browser DOM

    const root = setup(() => {
      const sc = createSegmentedControl({ defaultValue: "day" });
      return sc.Root({}, [
        sc.Label({}, "View Mode"),
        sc.Indicator({}),
        sc.Item({ value: "day", label: "Day" }),
        sc.Item({ value: "week", label: "Week" }),
      ]);
    });

    expect(await axe(root)).toHaveNoViolations();
  });

  it("should handle uncontrolled state with defaultValue and clicks", () => {
    const onChange = vi.fn();
    const root = setup(() => {
      const sc = createSegmentedControl({
        defaultValue: "month",
        onChange,
      });
      return sc.Root({}, [
        sc.Label({}, "Calendar View"),
        sc.Indicator({}),
        sc.Item({ value: "day", label: "Day" }),
        sc.Item({ value: "week", label: "Week" }),
        sc.Item({ value: "month", label: "Month" }),
      ]);
    });

    const inputs = root.querySelectorAll("input") as NodeListOf<HTMLInputElement>;
    const items = root.querySelectorAll("[role='group']");
    const labels = root.querySelectorAll("label");

    const checked2 = isSSR ? inputs[2]?.hasAttribute("checked") : inputs[2]?.checked;
    expect(checked2).toBe(true);
    expect(items[2]?.getAttribute("data-checked")).toBe("");
    expect(items[0]?.hasAttribute("data-checked")).toBe(false);

    if (!isSSR) {
      labels[0]?.click();
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith("day");
      expect(inputs[0]?.checked).toBe(true);
      expect(inputs[2]?.checked).toBe(false);
      expect(items[0]?.getAttribute("data-checked")).toBe("");
      expect(items[2]?.hasAttribute("data-checked")).toBe(false);
    }
  });

  it("should handle controlled state updates", () => {
    let setValue!: (v: string) => void;
    const onChange = vi.fn();

    const root = setup(() => {
      const value = createValue("day");
      setValue = (v: string) => value(v);

      const sc = createSegmentedControl({
        value,
        onChange,
      });
      return sc.Root({}, [
        sc.Indicator({}),
        sc.Item({ value: "day", label: "Day" }),
        sc.Item({ value: "week", label: "Week" }),
      ]);
    });

    const inputs = root.querySelectorAll("input") as NodeListOf<HTMLInputElement>;
    const items = root.querySelectorAll("[role='group']");

    expect(items[0]?.hasAttribute("data-checked")).toBe(true);
    expect(items[1]?.hasAttribute("data-checked")).toBe(false);

    if (!isSSR) {
      const labels = root.querySelectorAll("label");
      labels[1]?.click();
      expect(onChange).toHaveBeenCalledWith("week");

      setValue("week");
      expect(items[1]?.hasAttribute("data-checked")).toBe(true);
      expect(items[0]?.hasAttribute("data-checked")).toBe(false);

      setValue("day");
      expect(inputs[0]?.checked).toBe(true);
      expect(inputs[1]?.checked).toBe(false);
      expect(items[0]?.hasAttribute("data-checked")).toBe(true);
      expect(items[1]?.hasAttribute("data-checked")).toBe(false);
    }
  });

  it("should support vertical orientation", () => {
    const root = setup(() => {
      const sc = createSegmentedControl({ orientation: "vertical" });
      return sc.Root({}, [
        sc.Indicator({}),
        sc.Item({ value: "v1", label: "Vertical 1" }),
        sc.Item({ value: "v2", label: "Vertical 2" }),
      ]);
    });

    const radiogroup = root.querySelector("[role='radiogroup']") as HTMLElement;
    const indicator = root.querySelector("[role='presentation']") as HTMLElement;

    expect(radiogroup.getAttribute("aria-orientation")).toBe("vertical");
    expect(indicator.getAttribute("data-orientation")).toBe("vertical");
  });

  it("should prevent selection when disabled or readOnly", () => {
    const onChange = vi.fn();
    const root = setup(() => {
      const sc = createSegmentedControl({
        readOnly: true,
        defaultValue: "day",
        onChange,
      });
      return sc.Root({}, [
        sc.Indicator({}),
        sc.Item({ value: "day", label: "Day" }),
        sc.Item({ value: "week", label: "Week" }),
      ]);
    });

    const radiogroup = root.querySelector("[role='radiogroup']") as HTMLElement;
    expect(radiogroup.hasAttribute("data-readonly")).toBe(true);
    expect(radiogroup.getAttribute("aria-readonly")).toBe("true");

    if (!isSSR) {
      const labels = root.querySelectorAll("label");
      labels[1]?.click();
      expect(onChange).not.toHaveBeenCalled();
      const inputs = root.querySelectorAll("input") as NodeListOf<HTMLInputElement>;
      expect(inputs[0]?.checked).toBe(true);
      expect(inputs[1]?.checked).toBe(false);
    }
  });

  it("should disable individual item when disabled prop is set", () => {
    const onChange = vi.fn();
    const root = setup(() => {
      const sc = createSegmentedControl({
        defaultValue: "day",
        onChange,
      });
      return sc.Root({}, [
        sc.Indicator({}),
        sc.Item({ value: "day", label: "Day" }),
        sc.Item({ value: "week", label: "Week", disabled: true }),
      ]);
    });

    const items = root.querySelectorAll("[role='group']");
    const inputs = root.querySelectorAll("input") as NodeListOf<HTMLInputElement>;

    expect(items[1]?.hasAttribute("data-disabled")).toBe(true);
    expect(inputs[1]?.disabled).toBe(true);

    if (!isSSR) {
      const labels = root.querySelectorAll("label");
      labels[1]?.click();
      expect(onChange).not.toHaveBeenCalled();
      expect(inputs[0]?.checked).toBe(true);
      expect(inputs[1]?.checked).toBe(false);
    }
  });

  it("should support validationState and error message linkage", () => {
    let setValidation!: (v: ValidationState) => void;

    const root = setup(() => {
      const valState = createValue<ValidationState | undefined>("valid");
      setValidation = (v: ValidationState) => valState(v);

      const sc = createSegmentedControl({ validationState: valState });
      return sc.Root({}, [
        sc.Label({}, "View Mode"),
        sc.Item({ value: "day", label: "Day" }),
        sc.ErrorMessage({}, "Please select a view mode"),
      ]);
    });

    const radiogroup = root.querySelector("[role='radiogroup']") as HTMLElement;
    expect(radiogroup.hasAttribute("data-valid")).toBe(true);
    expect(radiogroup.hasAttribute("data-invalid")).toBe(false);
    expect(radiogroup.getAttribute("aria-invalid")).toBeNull();

    if (!isSSR) {
      setValidation("invalid");
      expect(radiogroup.hasAttribute("data-invalid")).toBe(true);
      expect(radiogroup.getAttribute("aria-invalid")).toBe("true");

      const error = root.querySelector(`#${radiogroup.id}-error-message`);
      expect(error).not.toBeNull();
      expect(radiogroup.getAttribute("aria-describedby")).toContain(error?.id);
    }
  });

  it("should restore defaultValue on parent form reset", () => {
    const root = setup(() => {
      const sc = createSegmentedControl({ defaultValue: "day" });
      return $("form", [
        sc.Root({}, [
          sc.Label({}, "View"),
          sc.Item({ value: "day", label: "Day" }),
          sc.Item({ value: "week", label: "Week" }),
        ]),
      ]);
    });

    const form = root.querySelector("form") as HTMLFormElement;
    const inputs = root.querySelectorAll("input") as NodeListOf<HTMLInputElement>;
    const labels = root.querySelectorAll("label");

    if (!isSSR) {
      labels[1]?.click();
      expect(inputs[1]?.checked).toBe(true);
      expect(inputs[0]?.checked).toBe(false);

      form.reset();
      expect(inputs[0]?.checked).toBe(true);
      expect(inputs[1]?.checked).toBe(false);
    }
  });

  it("should support all-in-one declarative SegmentedControl component", () => {
    const onChange = vi.fn();
    const root = setup(() =>
      SegmentedControl({
        className: "my-segmented-control",
        label: "Layout",
        defaultValue: "grid",
        onChange,
        items: [
          { value: "list", label: "List" },
          { value: "grid", label: "Grid" },
          { value: "table", label: "Table" },
        ],
      }),
    );

    const radiogroup = root.querySelector("[role='radiogroup']") as HTMLElement;
    const indicator = root.querySelector("[role='presentation']") as HTMLElement;
    const items = root.querySelectorAll("[role='group']");
    const inputs = root.querySelectorAll("input") as NodeListOf<HTMLInputElement>;

    expect(radiogroup).not.toBeNull();
    expect(radiogroup.classList.contains("my-segmented-control")).toBe(true);
    expect(indicator).not.toBeNull();
    expect(items.length).toBe(3);
    expect(inputs.length).toBe(3);

    const checked1 = isSSR ? inputs[1]?.hasAttribute("checked") : inputs[1]?.checked;
    expect(checked1).toBe(true);

    if (!isSSR) {
      const labels = root.querySelectorAll("label");
      labels[0]?.click();
      expect(onChange).toHaveBeenCalledWith("list");
      expect(inputs[0]?.checked).toBe(true);
      expect(inputs[1]?.checked).toBe(false);
    }
  });

  it("should support dynamic reactive item lists with List()", () => {
    let setItems!: (items: SegmentedControlItemDescriptor[]) => void;

    const root = setup(() => {
      const itemsValue = createValue<SegmentedControlItemDescriptor[]>([
        { value: "opt1", label: "Option 1" },
        { value: "opt2", label: "Option 2" },
      ]);
      setItems = (v) => itemsValue(v);

      return SegmentedControl({
        defaultValue: "opt1",
        items: itemsValue,
      });
    });

    let items = root.querySelectorAll("[role='group']");
    expect(items.length).toBe(2);

    if (!isSSR) {
      setItems([
        { value: "opt1", label: "Option 1" },
        { value: "opt2", label: "Option 2" },
        { value: "opt3", label: "Option 3" },
      ]);

      items = root.querySelectorAll("[role='group']");
      expect(items.length).toBe(3);
    }
  });

  it("supports sc.List helper in Tier 2 coordinator with custom renderItem", () => {
    const root = setup(() => {
      const sc = createSegmentedControl({ defaultValue: "tab-1" });
      const dynamicItems = createValue<SegmentedControlItemDescriptor[]>([
        { value: "tab-1", label: "Tab 1" },
        { value: "tab-2", label: "Tab 2" },
      ]);

      return sc.Root({}, [
        sc.List(dynamicItems, {
          renderItem: (itemVal, _key, inst) =>
            inst.Root({}, [
              inst.Input(),
              inst.Label(
                {},
                itemVal.as((i) => `Custom: ${i.label}`),
              ),
            ]),
        }),
      ]);
    });

    const items = root.querySelectorAll("[role='group']");
    expect(items.length).toBe(2);
    expect(items[0]?.textContent).toContain("Custom: Tab 1");
    expect(items[1]?.textContent).toContain("Custom: Tab 2");
  });

  it("should support keyboard navigation across items with arrow keys, Home, and End", () => {
    const onChange = vi.fn();
    const root = setup(() => {
      return SegmentedControl({
        defaultValue: "week",
        onChange,
        items: [
          { value: "day", label: "Day" },
          { value: "week", label: "Week" },
          { value: "month", label: "Month" },
          { value: "year", label: "Year" },
        ],
      });
    });

    const inputs = root.querySelectorAll("input") as NodeListOf<HTMLInputElement>;
    expect(inputs.length).toBe(4);

    // Initial state: "week" (index 1) is selected
    expect(inputs[1]?.checked).toBe(true);

    if (!isSSR) {
      // ArrowRight from "week" (1) -> "month" (2)
      inputs[1]?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
      expect(onChange).toHaveBeenCalledWith("month");
      expect(inputs[2]?.checked).toBe(true);
      expect(document.activeElement).toBe(inputs[2]);

      // ArrowDown from "month" (2) -> "year" (3)
      inputs[2]?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
      expect(onChange).toHaveBeenCalledWith("year");
      expect(inputs[3]?.checked).toBe(true);
      expect(document.activeElement).toBe(inputs[3]);

      // ArrowRight from "year" (3) wraps -> "day" (0)
      inputs[3]?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
      expect(onChange).toHaveBeenCalledWith("day");
      expect(inputs[0]?.checked).toBe(true);
      expect(document.activeElement).toBe(inputs[0]);

      // ArrowLeft from "day" (0) wraps -> "year" (3)
      inputs[0]?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
      expect(onChange).toHaveBeenCalledWith("year");
      expect(inputs[3]?.checked).toBe(true);
      expect(document.activeElement).toBe(inputs[3]);

      // ArrowUp from "year" (3) -> "month" (2)
      inputs[3]?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
      expect(onChange).toHaveBeenCalledWith("month");
      expect(inputs[2]?.checked).toBe(true);
      expect(document.activeElement).toBe(inputs[2]);

      // Home moves to first item: "day" (0)
      inputs[2]?.dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true }));
      expect(onChange).toHaveBeenCalledWith("day");
      expect(inputs[0]?.checked).toBe(true);
      expect(document.activeElement).toBe(inputs[0]);

      // End moves to last item: "year" (3)
      inputs[0]?.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
      expect(onChange).toHaveBeenCalledWith("year");
      expect(inputs[3]?.checked).toBe(true);
      expect(document.activeElement).toBe(inputs[3]);
    }
  });

  it("should focus input and select when clicking the item container", () => {
    const onChange = vi.fn();
    const root = setup(() => {
      return SegmentedControl({
        defaultValue: "day",
        onChange,
        items: [
          { value: "day", label: "Day" },
          { value: "week", label: "Week" },
        ],
      });
    });

    const items = root.querySelectorAll("[role='group']");
    const inputs = root.querySelectorAll("input") as NodeListOf<HTMLInputElement>;

    if (!isSSR) {
      // Click container of item 1 (week)
      (items[1] as HTMLElement)?.click();
      expect(onChange).toHaveBeenCalledWith("week");
      expect(inputs[1]?.checked).toBe(true);
      expect(document.activeElement).toBe(inputs[1]);
    }
  });

  it("should include input and support keyboard when custom children are passed to sc.Item", () => {
    const root = setup(() => {
      const sc = createSegmentedControl({ defaultValue: "light" });
      return sc.Root({}, [
        sc.Indicator({}),
        sc.Item({ value: "light" }, [$("span", {}, "Light")]),
        sc.Item({ value: "dark" }, [$("span", {}, "Dark")]),
      ]);
    });

    const inputs = root.querySelectorAll("input") as NodeListOf<HTMLInputElement>;
    expect(inputs.length).toBe(2);
    expect(inputs[0]?.value).toBe("light");
    expect(inputs[1]?.value).toBe("dark");
    expect(inputs[0]?.checked).toBe(true);

    if (!isSSR) {
      inputs[0]?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
      expect(inputs[1]?.checked).toBe(true);
      expect(document.activeElement).toBe(inputs[1]);
    }
  });

  it("should throw SeidrError when subcomponents are instantiated without an instance", () => {
    expect(() => SegmentedControlRoot({})).toThrow("SegmentedControlRoot requires an instance coordinator");
    expect(() => SegmentedControlItem({})).toThrow("SegmentedControlItem requires an instance coordinator");
    expect(() => SegmentedControlItemInput({})).toThrow("SegmentedControlItemInput requires an instance coordinator");
    expect(() => SegmentedControlIndicator({})).toThrow("SegmentedControlIndicator requires an instance coordinator");
  });

  it("should automatically reset selection to the first remaining non-disabled option when the selected option is dynamically removed", () => {
    if (isSSR) return;

    const onChange = vi.fn();
    let setItems!: (items: SegmentedControlItemDescriptor[]) => void;
    let scRef!: ReturnType<typeof createSegmentedControl>;

    const root = setup(() => {
      const itemsVal = createValue<SegmentedControlItemDescriptor[]>([
        { value: "disabled-first", label: "Disabled First", disabled: true },
        { value: "alpha", label: "Alpha" },
        { value: "beta", label: "Beta" },
        { value: "gamma", label: "Gamma" },
      ]);
      setItems = (next) => itemsVal(next);

      scRef = createSegmentedControl({ defaultValue: "gamma", onChange });
      return scRef.Root({}, [scRef.Indicator({}), scRef.List(itemsVal)]);
    });

    // Initially "gamma" is selected
    expect(scRef.selectedValue()).toBe("gamma");
    const initialItems = root.querySelectorAll("[role='group']");
    expect(scRef.selectedItemElement()).toBe(initialItems[3]);

    // Remove the currently selected "gamma" -> should skip disabled "disabled-first" and select "alpha"
    setItems([
      { value: "disabled-first", label: "Disabled First", disabled: true },
      { value: "alpha", label: "Alpha" },
      { value: "beta", label: "Beta" },
    ]);

    expect(scRef.selectedValue()).toBe("alpha");
    expect(onChange).toHaveBeenCalledWith("alpha");
    const afterFirstRemovalItems = root.querySelectorAll("[role='group']");
    const afterFirstRemovalInputs = root.querySelectorAll("input") as NodeListOf<HTMLInputElement>;
    expect(afterFirstRemovalInputs[1]?.checked).toBe(true);
    expect(afterFirstRemovalItems[1]?.hasAttribute("data-checked")).toBe(true);
    expect(scRef.selectedItemElement()).toBe(afterFirstRemovalItems[1]);

    // Now remove "alpha" -> should select "beta"
    setItems([
      { value: "disabled-first", label: "Disabled First", disabled: true },
      { value: "beta", label: "Beta" },
    ]);

    expect(scRef.selectedValue()).toBe("beta");
    expect(onChange).toHaveBeenCalledWith("beta");
    const afterSecondRemovalItems = root.querySelectorAll("[role='group']");
    const afterSecondRemovalInputs = root.querySelectorAll("input") as NodeListOf<HTMLInputElement>;
    expect(afterSecondRemovalInputs[1]?.checked).toBe(true);
    expect(scRef.selectedItemElement()).toBe(afterSecondRemovalItems[1]);

    // Unmounting the whole SegmentedControl should NOT spuriously fire onChange again
    const callsBeforeUnmount = onChange.mock.calls.length;
    unmount();
    expect(onChange).toHaveBeenCalledTimes(callsBeforeUnmount);
  });

  it("should automatically reset controlled selection when the selected option is dynamically removed", () => {
    if (isSSR) return;

    const selected = createValue("monthly");
    const onChange = vi.fn((val: string) => selected(val));
    const segments = createValue<SegmentedControlItemDescriptor[]>([
      { value: "daily", label: "Daily" },
      { value: "weekly", label: "Weekly" },
      { value: "monthly", label: "Monthly" },
    ]);

    const root = setup(() =>
      SegmentedControl({
        value: selected,
        onChange,
        items: segments,
      }),
    );

    expect(selected()).toBe("monthly");

    // Remove the currently selected "monthly" option
    segments([
      { value: "daily", label: "Daily" },
      { value: "weekly", label: "Weekly" },
    ]);

    expect(selected()).toBe("daily");
    expect(onChange).toHaveBeenCalledWith("daily");
    const inputs = root.querySelectorAll("input") as NodeListOf<HTMLInputElement>;
    expect(inputs[0]?.checked).toBe(true);
    expect(inputs[1]?.checked).toBe(false);
  });

  it("should not move selectedItemElement when disabled or readOnly blocks setSelectedValue", () => {
    if (isSSR) return;

    let sc!: ReturnType<typeof createSegmentedControl>;

    const root = setup(() => {
      sc = createSegmentedControl({ defaultValue: "day", readOnly: true });
      return sc.Root({}, [
        sc.Indicator({}),
        sc.Item({ value: "day", label: "Day" }),
        sc.Item({ value: "week", label: "Week" }),
      ]);
    });

    const items = root.querySelectorAll("[role='group']");
    expect(sc.selectedItemElement()).toBe(items[0]);

    // Attempt to change selection while readOnly -> indicator element must stay on items[0]
    sc.setSelectedValue("week");
    expect(sc.selectedValue()).toBe("day");
    expect(sc.selectedItemElement()).toBe(items[0]);
  });

  it("should not render empty ItemDescription or extra wrapper div when description is omitted in sc.List", () => {
    const root = setup(() => {
      const itemsVal = createValue<SegmentedControlItemDescriptor[]>([
        { value: "day", label: "Day", id: "seg-day", control: false, itemProps: { dataTest: "custom" } },
        { value: "week", label: "Week", description: "7 days" },
      ]);
      return SegmentedControl({
        defaultValue: "day",
        items: itemsVal,
      });
    });

    const dayItem = root.querySelector("#seg-day") as HTMLElement;
    const descriptions = root.querySelectorAll("[data-part='ItemDescription']");

    expect(dayItem).not.toBeNull();
    expect(dayItem.getAttribute("data-test")).toBe("custom");
    // control: false respected
    expect(dayItem.querySelector("[data-part='ItemControl']")).toBeNull();
    // No empty ItemDescription and no extra wrapper div inside dayItem
    expect(dayItem.querySelector("[data-part='ItemDescription']")).toBeNull();
    expect(dayItem.querySelectorAll("div").length).toBe(0);

    // Only week item has an ItemDescription, and its input references it via aria-describedby
    expect(descriptions.length).toBe(1);
    expect(descriptions[0]?.textContent).toBe("7 days");
    const inputs = root.querySelectorAll("input") as NodeListOf<HTMLInputElement>;
    expect(inputs[1]?.getAttribute("aria-describedby")).toContain(descriptions[0]?.id);
  });

  it("should not leak value/disabled on Item or hook options on Root and should forward refs via composeRefs", () => {
    if (isSSR) return;

    const userRootRef = createRef<HTMLElement>();
    const userItemRef = createRef<HTMLElement>();

    const root = setup(() => {
      const sc = createSegmentedControl({ defaultValue: "day" });
      const dayItem = sc.createItem({ value: "day", disabled: true });
      return sc.Root(
        {
          ref: userRootRef,
          name: "leaked",
          defaultValue: "leaked",
          disabled: true,
        },
        [
          sc.Indicator({}),
          dayItem.Root({ ref: userItemRef, value: "day", disabled: true }, [dayItem.Input(), dayItem.Label({}, "Day")]),
        ],
      );
    });

    const radiogroup = root.querySelector("[role='radiogroup']") as HTMLElement;
    const itemEl = root.querySelector("[role='group']") as HTMLElement;

    expect(radiogroup.getAttribute("data-orientation")).toBe("horizontal");
    expect(radiogroup.hasAttribute("name")).toBe(false);
    expect(radiogroup.hasAttribute("defaultvalue")).toBe(false);
    expect(radiogroup.hasAttribute("disabled")).toBe(false);

    expect(itemEl.hasAttribute("value")).toBe(false);
    expect(itemEl.hasAttribute("disabled")).toBe(false);

    expect(userRootRef()).toBe(radiogroup);
    expect(userItemRef()).toBe(itemEl);

    unmount();
    expect(userRootRef()).toBeNull();
    expect(userItemRef()).toBeNull();
  });

  it("should not expose unbound top-level Item* helpers on SegmentedControlInstance", () => {
    let instance!: ReturnType<typeof createSegmentedControl>;
    setup(() => {
      instance = createSegmentedControl();
      return instance.Root({}, [instance.Item({ value: "a", label: "A" })]);
    });

    expect("ItemInput" in instance).toBe(false);
    expect("ItemControl" in instance).toBe(false);
    expect("ItemIndicator" in instance).toBe(false);
    expect("ItemLabel" in instance).toBe(false);
    expect("ItemDescription" in instance).toBe(false);
  });

  it("skips initial ResizeObserver delivery after switching segments so transitions are not disabled", () => {
    if (isSSR) return;

    let roCallback: ResizeObserverCallback | undefined;
    const origRO = globalThis.ResizeObserver;
    const origRAF = globalThis.requestAnimationFrame;
    const origCAF = globalThis.cancelAnimationFrame;

    globalThis.ResizeObserver = class {
      constructor(cb: ResizeObserverCallback) {
        roCallback = cb;
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
    globalThis.requestAnimationFrame = () => 1;
    globalThis.cancelAnimationFrame = () => {};

    try {
      const root = setup(() =>
        SegmentedControl({
          defaultValue: "a",
          items: [
            { value: "a", label: "A" },
            { value: "b", label: "B" },
          ],
        }),
      );

      const indicator = root.querySelector("[data-part='Indicator']") as HTMLElement;
      const items = root.querySelectorAll<HTMLElement>("[data-part='Item']");

      items[1]!.click();
      // Initial callback scheduled by ro.observe() must be skipped (no data-resizing)
      roCallback?.([], {} as ResizeObserver);
      expect(indicator.hasAttribute("data-resizing")).toBe(false);

      // Subsequent genuine resize callback sets data-resizing
      roCallback?.([], {} as ResizeObserver);
      expect(indicator.hasAttribute("data-resizing")).toBe(true);
    } finally {
      globalThis.ResizeObserver = origRO;
      globalThis.requestAnimationFrame = origRAF;
      globalThis.cancelAnimationFrame = origCAF;
    }
  });
});
