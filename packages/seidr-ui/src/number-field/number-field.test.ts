import { $, createComponent, createRef, createValue, isValue, mount, type SeidrChild } from "@fimbul-works/seidr";
import { describeDualMode } from "@fimbul-works/seidr/testing";
import { axe } from "vi-axe";
import { afterEach, expect, it, vi } from "vitest";
import { createNumberField, NumberField } from "./index.js";

describeDualMode("NumberField", ({ getDocument, isSSR }) => {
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

  const getInputValue = (el: HTMLInputElement | null) => {
    if (!el) return "";
    return isSSR ? (el.getAttribute("value") ?? "") : el.value;
  };

  const isButtonDisabled = (el: HTMLButtonElement | null) => {
    if (!el) return false;
    return isSSR ? el.hasAttribute("disabled") : el.disabled;
  };

  const isInputDisabled = (el: HTMLInputElement | null) => {
    if (!el) return false;
    return isSSR ? el.hasAttribute("disabled") : el.disabled;
  };

  const isInputReadOnly = (el: HTMLInputElement | null) => {
    if (!el) return false;
    return isSSR ? el.hasAttribute("readonly") : el.readOnly;
  };

  it("renders with default props and proper semantic and ARIA attributes", () => {
    const root = setup(() =>
      NumberField({
        defaultValue: 10,
        minValue: 0,
        maxValue: 100,
        label: "Quantity",
        description: "Choose an amount between 0 and 100",
      }),
    );

    const rootEl = root.querySelector("[data-part='Root']") as HTMLElement;
    const input = root.querySelector("[role='spinbutton']") as HTMLInputElement;
    const label = root.querySelector("[data-part='Label']") as HTMLLabelElement;
    const desc = root.querySelector("[data-part='Description']") as HTMLElement;
    const hidden = root.querySelector("[data-part='HiddenInput']") as HTMLInputElement;
    const incBtn = root.querySelector("[data-part='IncrementTrigger']") as HTMLButtonElement;
    const decBtn = root.querySelector("[data-part='DecrementTrigger']") as HTMLButtonElement;

    expect(rootEl).not.toBeNull();
    expect(rootEl.getAttribute("data-component")).toBe("NumberField");
    expect(rootEl.getAttribute("data-part")).toBe("Root");
    expect(rootEl.getAttribute("role")).toBe("group");

    expect(input).not.toBeNull();
    expect(input.getAttribute("data-component")).toBe("NumberField");
    expect(input.getAttribute("data-part")).toBe("Input");
    expect(getInputValue(input)).toBe("10");
    expect(input.getAttribute("aria-valuenow")).toBe("10");
    expect(input.getAttribute("aria-valuemin")).toBe("0");
    expect(input.getAttribute("aria-valuemax")).toBe("100");
    expect(input.getAttribute("inputmode")).toBe("decimal");

    expect(label).not.toBeNull();
    expect(label.getAttribute("data-component")).toBe("NumberField");
    expect(label.getAttribute("data-part")).toBe("Label");
    expect(label.getAttribute("for")).toBe(input.id);
    expect(input.getAttribute("aria-labelledby")).toBe(label.id);

    expect(desc).not.toBeNull();
    expect(desc.getAttribute("data-component")).toBe("NumberField");
    expect(desc.getAttribute("data-part")).toBe("Description");
    expect(input.getAttribute("aria-describedby")).toBe(desc.id);

    expect(hidden).not.toBeNull();
    expect(hidden.getAttribute("data-component")).toBe("NumberField");
    expect(hidden.getAttribute("data-part")).toBe("HiddenInput");
    expect(getInputValue(hidden)).toBe("10");
    expect(hidden.getAttribute("aria-hidden")).toBe("true");

    expect(incBtn).not.toBeNull();
    expect(incBtn.getAttribute("data-component")).toBe("NumberField");
    expect(incBtn.getAttribute("data-part")).toBe("IncrementTrigger");
    expect(incBtn.getAttribute("aria-controls")).toBe(input.id);

    expect(decBtn).not.toBeNull();
    expect(decBtn.getAttribute("data-component")).toBe("NumberField");
    expect(decBtn.getAttribute("data-part")).toBe("DecrementTrigger");
    expect(decBtn.getAttribute("aria-controls")).toBe(input.id);
  });

  it("passes axe accessibility checks", async () => {
    const root = setup(() =>
      NumberField({
        defaultValue: 5,
        minValue: 0,
        maxValue: 10,
        label: "Score",
      }),
    );

    if (isSSR) return;

    expect(await axe(root)).toHaveNoViolations();
  });

  it("supports fine-grained composition via createNumberField (Tier 2)", () => {
    const root = setup(() => {
      const nf = createNumberField({ defaultValue: 42 });
      return nf.Root({}, [
        nf.Label({}, "Custom Label"),
        nf.DecrementTrigger({}, "Minus"),
        nf.Input(),
        nf.IncrementTrigger({}, "Plus"),
        nf.HiddenInput(),
      ]);
    });

    const input = root.querySelector("[role='spinbutton']") as HTMLInputElement;
    expect(input).not.toBeNull();
    expect(getInputValue(input)).toBe("42");
    expect(root.querySelector("[data-part='DecrementTrigger']")?.textContent).toBe("Minus");
    expect(root.querySelector("[data-part='IncrementTrigger']")?.textContent).toBe("Plus");
  });

  it("formats value using Intl.NumberFormat options", () => {
    const root = setup(() =>
      NumberField({
        defaultValue: 1234.5,
        locale: "en-US",
        formatOptions: {
          style: "currency",
          currency: "USD",
        },
      }),
    );

    const input = root.querySelector("[role='spinbutton']") as HTMLInputElement;
    const hidden = root.querySelector("[data-part='HiddenInput']") as HTMLInputElement;

    expect(getInputValue(input)).toBe("$1,234.50");
    expect(getInputValue(hidden)).toBe("1234.5");
  });

  it("increments and decrements value on trigger click", () => {
    const onRawChange = vi.fn();
    const root = setup(() =>
      NumberField({
        defaultValue: 10,
        step: 2,
        minValue: 0,
        maxValue: 20,
        onRawValueChange: onRawChange,
      }),
    );

    const input = root.querySelector("[role='spinbutton']") as HTMLInputElement;
    const hidden = root.querySelector("[data-part='HiddenInput']") as HTMLInputElement;
    const incBtn = root.querySelector("[data-part='IncrementTrigger']") as HTMLButtonElement;
    const decBtn = root.querySelector("[data-part='DecrementTrigger']") as HTMLButtonElement;

    if (isSSR) return;

    incBtn.click();
    expect(getInputValue(input)).toBe("12");
    expect(getInputValue(hidden)).toBe("12");
    expect(onRawChange).toHaveBeenCalledWith(12);

    decBtn.click();
    expect(getInputValue(input)).toBe("10");
    expect(getInputValue(hidden)).toBe("10");
    expect(onRawChange).toHaveBeenCalledWith(10);
  });

  it("disables decrement button at minValue and increment button at maxValue", () => {
    const root = setup(() =>
      NumberField({
        defaultValue: 0,
        minValue: 0,
        maxValue: 1,
        step: 1,
      }),
    );

    const incBtn = root.querySelector("[data-part='IncrementTrigger']") as HTMLButtonElement;
    const decBtn = root.querySelector("[data-part='DecrementTrigger']") as HTMLButtonElement;

    expect(isButtonDisabled(decBtn)).toBe(true);
    expect(isButtonDisabled(incBtn)).toBe(false);

    if (isSSR) return;

    incBtn.click();
    expect(isButtonDisabled(decBtn)).toBe(false);
    expect(isButtonDisabled(incBtn)).toBe(true);
  });

  it("handles keyboard navigation: ArrowUp, ArrowDown, PageUp, PageDown, Home, End", () => {
    const root = setup(() =>
      NumberField({
        defaultValue: 5,
        step: 1,
        largeStep: 5,
        minValue: 0,
        maxValue: 20,
      }),
    );

    const input = root.querySelector("[role='spinbutton']") as HTMLInputElement;

    if (isSSR) return;

    input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    expect(getInputValue(input)).toBe("6");

    input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    expect(getInputValue(input)).toBe("5");

    input.dispatchEvent(new KeyboardEvent("keydown", { key: "PageUp", bubbles: true }));
    expect(getInputValue(input)).toBe("10");

    input.dispatchEvent(new KeyboardEvent("keydown", { key: "PageDown", bubbles: true }));
    expect(getInputValue(input)).toBe("5");

    input.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
    expect(getInputValue(input)).toBe("20");

    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true }));
    expect(getInputValue(input)).toBe("0");
  });

  it("handles mouse wheel when input is focused", () => {
    const root = setup(() =>
      NumberField({
        defaultValue: 10,
        step: 1,
        changeOnWheel: true,
      }),
    );

    const input = root.querySelector("[role='spinbutton']") as HTMLInputElement;

    if (isSSR) return;

    input.focus();

    input.dispatchEvent(new WheelEvent("wheel", { deltaY: -100, bubbles: true }));
    expect(getInputValue(input)).toBe("11");

    input.dispatchEvent(new WheelEvent("wheel", { deltaY: 100, bubbles: true }));
    expect(getInputValue(input)).toBe("10");
  });

  it("supports controlled rawValue with reactive Value", () => {
    const rawVal = createValue<number | undefined>(25, { id: "test-controlled-raw-value" });
    const onRawChange = vi.fn();

    const root = setup(() =>
      NumberField({
        rawValue: rawVal,
        onRawValueChange: onRawChange,
      }),
    );

    const input = root.querySelector("[role='spinbutton']") as HTMLInputElement;
    expect(getInputValue(input)).toBe("25");

    if (isSSR) return;

    rawVal(50);
    expect(getInputValue(input)).toBe("50");

    const incBtn = root.querySelector("[data-part='IncrementTrigger']") as HTMLButtonElement;
    incBtn.click();
    expect(onRawChange).toHaveBeenCalledWith(51);
  });

  it("supports disabled state", () => {
    const root = setup(() =>
      NumberField({
        defaultValue: 10,
        disabled: true,
      }),
    );

    const rootEl = root.querySelector("[data-part='Root']") as HTMLElement;
    const input = root.querySelector("[role='spinbutton']") as HTMLInputElement;
    const incBtn = root.querySelector("[data-part='IncrementTrigger']") as HTMLButtonElement;
    const decBtn = root.querySelector("[data-part='DecrementTrigger']") as HTMLButtonElement;

    expect(rootEl.hasAttribute("data-disabled")).toBe(true);
    expect(isInputDisabled(input)).toBe(true);
    expect(input.getAttribute("aria-disabled")).toBe("true");
    expect(isButtonDisabled(incBtn)).toBe(true);
    expect(isButtonDisabled(decBtn)).toBe(true);

    if (isSSR) return;

    incBtn.click();
    expect(getInputValue(input)).toBe("10");
  });

  it("supports readOnly state", () => {
    const root = setup(() =>
      NumberField({
        defaultValue: 10,
        readOnly: true,
      }),
    );

    const rootEl = root.querySelector("[data-part='Root']") as HTMLElement;
    const input = root.querySelector("[role='spinbutton']") as HTMLInputElement;
    const incBtn = root.querySelector("[data-part='IncrementTrigger']") as HTMLButtonElement;
    const decBtn = root.querySelector("[data-part='DecrementTrigger']") as HTMLButtonElement;

    expect(rootEl.hasAttribute("data-readonly")).toBe(true);
    expect(isInputReadOnly(input)).toBe(true);
    expect(input.getAttribute("aria-readonly")).toBe("true");
    expect(isButtonDisabled(incBtn)).toBe(false);
    expect(isButtonDisabled(decBtn)).toBe(false);

    if (isSSR) return;

    input.value = "99";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    expect(getInputValue(input)).toBe("10");

    input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    expect(getInputValue(input)).toBe("10");

    input.focus();
    input.dispatchEvent(new WheelEvent("wheel", { deltaY: -100, bubbles: true }));
    expect(getInputValue(input)).toBe("10");

    incBtn.click();
    expect(getInputValue(input)).toBe("11");
  });

  it("renders error message and sets aria-invalid when invalid", () => {
    const root = setup(() =>
      NumberField({
        defaultValue: 5,
        validationState: "invalid",
        errorMessage: "Value is out of range",
      }),
    );

    const rootEl = root.querySelector("[data-part='Root']") as HTMLElement;
    const input = root.querySelector("[role='spinbutton']") as HTMLInputElement;
    const errorMsg = root.querySelector("[data-part='ErrorMessage']") as HTMLElement;

    expect(rootEl.hasAttribute("data-invalid")).toBe(true);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(errorMsg).not.toBeNull();
    expect(errorMsg.textContent).toBe("Value is out of range");
    expect(input.getAttribute("aria-describedby")).toBe(errorMsg.id);
  });

  it("formats value on blur after user typing", () => {
    const root = setup(() =>
      NumberField({
        defaultValue: 100,
        locale: "en-US",
        formatOptions: {
          style: "currency",
          currency: "EUR",
        },
      }),
    );

    const input = root.querySelector("[role='spinbutton']") as HTMLInputElement;
    expect(getInputValue(input)).toBe("€100.00");

    if (isSSR) return;

    input.value = "250";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    expect(getInputValue(input)).toBe("250");

    input.dispatchEvent(new FocusEvent("blur", { bubbles: true }));
    expect(getInputValue(input)).toBe("€250.00");
  });

  it("handles controlled DerivedValue for value and rawValue without crashing", () => {
    if (isSSR) return;

    const baseVal = createValue("10");
    const derivedVal = baseVal.as((v) => v);
    const onChangeSpy = vi.fn((next: string) => baseVal(next));

    const root1 = setup(() =>
      NumberField({
        value: derivedVal,
        onChange: onChangeSpy,
        step: 1,
      }),
    );

    const input1 = root1.querySelector("[role='spinbutton']") as HTMLInputElement;
    const incBtn1 = root1.querySelector("[data-part='IncrementTrigger']") as HTMLButtonElement;
    expect(getInputValue(input1)).toBe("10");

    incBtn1.click();
    expect(onChangeSpy).toHaveBeenCalledTimes(1);
    expect(onChangeSpy).toHaveBeenCalledWith("11");
    expect(getInputValue(input1)).toBe("11");

    unmount();
    target.remove();

    const baseRaw = createValue(20);
    const derivedRaw = baseRaw.as((v) => v);
    const onRawSpy = vi.fn((next: number) => baseRaw(next));

    const root2 = setup(() =>
      NumberField({
        rawValue: derivedRaw,
        onRawValueChange: onRawSpy,
        step: 5,
      }),
    );

    const input2 = root2.querySelector("[role='spinbutton']") as HTMLInputElement;
    const incBtn2 = root2.querySelector("[data-part='IncrementTrigger']") as HTMLButtonElement;
    expect(getInputValue(input2)).toBe("20");

    incBtn2.click();
    expect(onRawSpy).toHaveBeenCalledTimes(1);
    expect(onRawSpy).toHaveBeenCalledWith(25);
    expect(getInputValue(input2)).toBe("25");
  });

  it("handles controlled writable Value for value without crashing", () => {
    if (isSSR) return;

    const val = createValue<string | number>("15");
    const onChangeSpy = vi.fn((next: string) => val(next));

    const root = setup(() =>
      NumberField({
        value: val,
        onChange: onChangeSpy,
        step: 1,
      }),
    );

    const input = root.querySelector("[role='spinbutton']") as HTMLInputElement;
    const incBtn = root.querySelector("[data-part='IncrementTrigger']") as HTMLButtonElement;
    expect(getInputValue(input)).toBe("15");

    incBtn.click();
    expect(val()).toBe("16");
    expect(getInputValue(input)).toBe("16");
    expect(onChangeSpy).toHaveBeenCalledTimes(1);
    expect(onChangeSpy).toHaveBeenCalledWith("16");
  });

  it("does not double-fire onRawValueChange on step, input, or blur", () => {
    if (isSSR) return;

    const onRawChange = vi.fn();
    const root = setup(() =>
      NumberField({
        defaultValue: 10,
        step: 2,
        locale: "en-US",
        formatOptions: { style: "currency", currency: "USD" },
        onRawValueChange: onRawChange,
      }),
    );

    const input = root.querySelector("[role='spinbutton']") as HTMLInputElement;
    const incBtn = root.querySelector("[data-part='IncrementTrigger']") as HTMLButtonElement;

    incBtn.click();
    expect(onRawChange).toHaveBeenCalledTimes(1);
    expect(onRawChange).toHaveBeenLastCalledWith(12);

    input.value = "25";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    expect(onRawChange).toHaveBeenCalledTimes(2);
    expect(onRawChange).toHaveBeenLastCalledWith(25);

    // Blur reformats "25" -> "$25.00" without changing rawValue (still 25)
    input.dispatchEvent(new FocusEvent("blur", { bubbles: true }));
    expect(getInputValue(input)).toBe("$25.00");
    expect(onRawChange).toHaveBeenCalledTimes(2);
  });

  it("updates aria-valuetext reactively when textValue falls back to formatted value", () => {
    if (isSSR) return;

    const customText = createValue<string | undefined>(undefined);
    const root = setup(() =>
      NumberField({
        defaultValue: 5,
        step: 1,
        textValue: customText,
      }),
    );

    const input = root.querySelector("[role='spinbutton']") as HTMLInputElement;
    const incBtn = root.querySelector("[data-part='IncrementTrigger']") as HTMLButtonElement;

    expect(input.getAttribute("aria-valuetext")).toBe("5");

    incBtn.click();
    expect(input.getAttribute("aria-valuetext")).toBe("6");

    customText("6 items");
    expect(input.getAttribute("aria-valuetext")).toBe("6 items");

    customText(undefined);
    expect(input.getAttribute("aria-valuetext")).toBe("6");
  });

  it("omits aria-valuemin and aria-valuemax when unbounded and steps without NaN", () => {
    const root = setup(() =>
      NumberField({
        defaultValue: 10,
        step: 1,
      }),
    );

    const input = root.querySelector("[role='spinbutton']") as HTMLInputElement;
    const incBtn = root.querySelector("[data-part='IncrementTrigger']") as HTMLButtonElement;

    expect(input.hasAttribute("aria-valuemin")).toBe(false);
    expect(input.hasAttribute("aria-valuemax")).toBe(false);

    if (isSSR) return;

    incBtn.click();
    expect(getInputValue(input)).toBe("11");
  });

  it("omits name attribute on hidden input when name option is not provided", () => {
    const root = setup(() =>
      NumberField({
        id: "my-nf",
        defaultValue: 5,
      }),
    );

    const hidden = root.querySelector("[data-part='HiddenInput']") as HTMLInputElement;
    expect(hidden.hasAttribute("name")).toBe(false);
  });

  it("keeps increment and decrement triggers enabled when readOnly is true", () => {
    const root = setup(() =>
      NumberField({
        defaultValue: 10,
        readOnly: true,
      }),
    );

    const incBtn = root.querySelector("[data-part='IncrementTrigger']") as HTMLButtonElement;
    const decBtn = root.querySelector("[data-part='DecrementTrigger']") as HTMLButtonElement;

    expect(isButtonDisabled(incBtn)).toBe(false);
    expect(isButtonDisabled(decBtn)).toBe(false);
    expect(incBtn.hasAttribute("data-disabled")).toBe(false);
    expect(decBtn.hasAttribute("data-disabled")).toBe(false);
  });

  it("syncs visible input DOM value on external controlled value updates after user interaction", () => {
    if (isSSR) return;

    const val = createValue("25");
    const root = setup(() =>
      NumberField({
        value: val.as((v) => v),
        onChange: (next) => val(next),
        step: 5,
      }),
    );

    const input = root.querySelector("[role='spinbutton']") as HTMLInputElement;
    const hidden = root.querySelector("[data-part='HiddenInput']") as HTMLInputElement;
    const incBtn = root.querySelector("[data-part='IncrementTrigger']") as HTMLButtonElement;

    expect(input.value).toBe("25");

    // Step via button so DOM input.value becomes dirty
    incBtn.click();
    expect(input.value).toBe("30");
    expect(hidden.value).toBe("30");

    // External updates must still overwrite the dirty DOM property
    val("75");
    expect(input.value).toBe("75");
    expect(hidden.value).toBe("75");

    val("");
    expect(input.value).toBe("");
    expect(hidden.value).toBe("");
  });

  it("registers custom id on Input and merges ARIA props cleanly", () => {
    const root = setup(() => {
      const nf = createNumberField({ defaultValue: 3 });
      return nf.Root({}, [
        nf.Label({}, "Count"),
        nf.Input({
          id: "custom-nf-input",
          ariaLabel: "Explicit Count",
          ariaLabelledBy: "ext-label",
          ariaDescribedBy: "ext-desc",
          ariaErrorMessage: "ext-err",
        }),
        nf.Description({}, "Hint"),
        nf.IncrementTrigger(),
      ]);
    });

    const input = root.querySelector("[role='spinbutton']") as HTMLInputElement;
    const label = root.querySelector("[data-part='Label']") as HTMLLabelElement;
    const desc = root.querySelector("[data-part='Description']") as HTMLElement;
    const incBtn = root.querySelector("[data-part='IncrementTrigger']") as HTMLButtonElement;

    expect(input.id).toBe("custom-nf-input");
    expect(label.getAttribute("for")).toBe("custom-nf-input");
    expect(incBtn.getAttribute("aria-controls")).toBe("custom-nf-input");
    expect(input.getAttribute("aria-label")).toBe("Explicit Count");
    expect(input.getAttribute("aria-labelledby")).toBe(`ext-label ${label.id} custom-nf-input`);
    expect(input.getAttribute("aria-describedby")).toBe(`${desc.id} ext-desc`);
    expect(input.getAttribute("aria-errormessage")).toBe("ext-err");
  });

  it("does not leak UseNumberFieldOptions onto NumberFieldRoot DOM element", () => {
    const root = setup(() =>
      NumberField({
        defaultValue: 10,
        minValue: 0,
        maxValue: 100,
        step: 5,
        largeStep: 25,
        changeOnWheel: false,
        locale: "en-US",
      }),
    );

    const rootEl = root.querySelector("[data-part='Root']") as HTMLElement;
    for (const attr of ["minvalue", "maxvalue", "step", "largestep", "changeonwheel", "locale", "defaultvalue"]) {
      expect(rootEl.hasAttribute(attr)).toBe(false);
    }
  });

  it("composes user refs on Root, Input, and HiddenInput and clears them on unmount", () => {
    if (isSSR) return;

    const rootUserRef = createRef<HTMLDivElement>();
    const inputUserRef = createRef<HTMLInputElement>();
    const hiddenUserRef = createRef<HTMLInputElement>();

    setup(() => {
      const nf = createNumberField({ defaultValue: 7 });
      return nf.Root({ ref: rootUserRef }, [nf.Input({ ref: inputUserRef }), nf.HiddenInput({ ref: hiddenUserRef })]);
    });

    expect(rootUserRef()).toBeInstanceOf(HTMLElement);
    expect(inputUserRef()).toBeInstanceOf(HTMLInputElement);
    expect(hiddenUserRef()).toBeInstanceOf(HTMLInputElement);

    unmount();
    expect(rootUserRef()).toBeNull();
    expect(inputUserRef()).toBeNull();
    expect(hiddenUserRef()).toBeNull();
  });

  it("restores defaultValue on form reset even when readOnly", () => {
    if (isSSR) return;

    const readOnly = createValue(false);
    let formEl!: HTMLFormElement;

    const root = setup(() => {
      const form = $("form", {}, [
        NumberField({
          defaultValue: 42,
          readOnly,
        }),
      ]);
      formEl = form;
      return form;
    });

    const input = root.querySelector("[role='spinbutton']") as HTMLInputElement;
    const incBtn = root.querySelector("[data-part='IncrementTrigger']") as HTMLButtonElement;
    incBtn.click();
    expect(getInputValue(input)).toBe("43");

    readOnly(true);
    formEl.reset();
    expect(getInputValue(input)).toBe("42");
  });

  it("keeps static controlled value and rawValue unwrapped without allocating Values", () => {
    let staticFormatted!: ReturnType<typeof createNumberField>;
    let staticRaw!: ReturnType<typeof createNumberField>;
    let uncontrolled!: ReturnType<typeof createNumberField>;
    let writable!: ReturnType<typeof createNumberField>;
    const rawSource = createValue<number | undefined>(10);

    setup(() => {
      staticFormatted = createNumberField({ value: "42" });
      staticRaw = createNumberField({ rawValue: 42 });
      uncontrolled = createNumberField({ defaultValue: 5 });
      writable = createNumberField({ rawValue: rawSource });
      return staticFormatted.Root({}, [staticFormatted.Input({})]);
    });

    expect(isValue(staticFormatted.value)).toBe(false);
    expect(staticFormatted.value).toBe("42");
    expect(isValue(staticFormatted.rawValue)).toBe(false);
    expect(staticFormatted.rawValue).toBe(42);
    expect(isValue(staticFormatted.textValue)).toBe(false);
    expect(staticFormatted.textValue).toBe("42");

    expect(isValue(staticRaw.rawValue)).toBe(false);
    expect(staticRaw.rawValue).toBe(42);

    expect(isValue(uncontrolled.value) && uncontrolled.value.isDerived).toBe(true);
    expect(isValue(uncontrolled.rawValue) && uncontrolled.rawValue.isDerived).toBe(true);

    expect(isValue(writable.rawValue) && writable.rawValue.isDerived).toBe(true);
  });
});
