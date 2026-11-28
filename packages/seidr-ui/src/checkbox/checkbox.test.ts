import { createComponent, createRef, createValue, mount } from "@fimbul-works/seidr";
import { describeDualMode } from "@fimbul-works/seidr/testing";
import { afterEach, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Checkbox, createCheckbox } from "./index.js";

describeDualMode("Checkbox", ({ getDocument, isSSR }) => {
  let target: HTMLElement;
  let unmount: () => void;

  afterEach(() => {
    unmount?.();
    target?.remove();
  });

  const setup = (factory: () => HTMLElement) => {
    target = getDocument().createElement("div");
    getDocument().body.appendChild(target);
    const App = createComponent(factory);
    unmount = mount(App, target);
    return target;
  };

  it("should generate default ids and aria attributes", () => {
    const root = setup(() => {
      const cb = createCheckbox();
      return cb.Root({}, [
        cb.Input({}),
        cb.Control({}, [cb.Indicator({ forceMount: createValue(true) }, "✓")]),
        cb.Label({}, "Subscribe to newsletter"),
      ]);
    });

    const group = root.querySelector("[role='group']") as HTMLElement;
    const input = root.querySelector("input") as HTMLInputElement;
    const control = root.querySelector(`#${group.id}-control`) as HTMLElement;
    const indicator = root.querySelector(`#${group.id}-indicator`) as HTMLElement;
    const label = root.querySelector("label") as HTMLLabelElement;

    expect(group).not.toBeNull();
    expect(input).not.toBeNull();
    expect(control).not.toBeNull();
    expect(indicator).not.toBeNull();
    expect(label).not.toBeNull();

    expect(input.id).toBe(`${group.id}-input`);
    const val = isSSR ? input.getAttribute("value") : input.value;
    expect(val).toBe("on");
    expect(label.getAttribute("for")).toBe(input.id);

    const isChecked = isSSR ? input.hasAttribute("checked") : input.checked;
    expect(isChecked).toBe(false);
  });

  it("should support custom ids", () => {
    const root = setup(() => {
      const cb = createCheckbox({ id: "my-custom-cb" });
      return cb.Root({}, [
        cb.Input({}),
        cb.Control({}, [cb.Indicator({ forceMount: createValue(true) }, "✓")]),
        cb.Label({}, "Custom Checkbox"),
      ]);
    });

    const group = root.querySelector("#my-custom-cb");
    const input = root.querySelector("#my-custom-cb-input");
    const control = root.querySelector("#my-custom-cb-control");
    const indicator = root.querySelector("#my-custom-cb-indicator");
    const label = root.querySelector("#my-custom-cb-label");

    expect(group).not.toBeNull();
    expect(input).not.toBeNull();
    expect(control).not.toBeNull();
    expect(indicator).not.toBeNull();
    expect(label).not.toBeNull();
  });

  it("should support custom name and value", () => {
    const root = setup(() => {
      const cb = createCheckbox({
        name: "terms",
        value: "accepted",
      });
      return cb.Root({}, [cb.Input({}), cb.Control({}), cb.Label({}, "Terms")]);
    });

    const input = root.querySelector("input") as HTMLInputElement;
    const name = isSSR ? input.getAttribute("name") : input.name;
    const value = isSSR ? input.getAttribute("value") : input.value;
    expect(name).toBe("terms");
    expect(value).toBe("accepted");
  });

  it("should support defaultChecked: true", () => {
    const root = setup(() => {
      return Checkbox({ defaultChecked: true, label: "Remember me" });
    });

    const group = root.querySelector("[role='group']") as HTMLElement;
    const input = root.querySelector("input") as HTMLInputElement;
    const indicator = root.querySelector(`#${group.id}-indicator`);

    const isChecked = isSSR ? input.hasAttribute("checked") : input.checked;
    expect(isChecked).toBe(true);
    expect(group.hasAttribute("data-checked")).toBe(true);
    expect(indicator).not.toBeNull();
  });

  it("should toggle checked state when clicking the control or input", () => {
    const onChange = vi.fn();
    const root = setup(() => {
      const cb = createCheckbox({ onChange });
      return cb.Root({}, [cb.Input({}), cb.Control({}), cb.Label({}, "Toggle me")]);
    });

    const group = root.querySelector("[role='group']") as HTMLElement;
    const input = root.querySelector("input") as HTMLInputElement;
    const control = root.querySelector(`#${group.id}-control`) as HTMLElement;

    const isChecked = isSSR ? input.hasAttribute("checked") : input.checked;
    expect(isChecked).toBe(false);
    expect(group.hasAttribute("data-checked")).toBe(false);

    if (!isSSR) {
      control.click();
      expect(input.checked).toBe(true);
      expect(group.hasAttribute("data-checked")).toBe(true);
      expect(onChange).toHaveBeenCalledWith(true);

      control.click();
      expect(input.checked).toBe(false);
      expect(group.hasAttribute("data-checked")).toBe(false);
      expect(onChange).toHaveBeenCalledWith(false);
    }
  });

  it("should toggle when pressing Space on the control", () => {
    const onChange = vi.fn();
    const root = setup(() => {
      const cb = createCheckbox({ onChange });
      return cb.Root({}, [cb.Input({}), cb.Control({}, cb.Indicator({}, "✓")), cb.Label({}, "Space key toggle")]);
    });

    const group = root.querySelector("[role='group']") as HTMLElement;
    const input = root.querySelector("input") as HTMLInputElement;
    const control = root.querySelector(`#${group.id}-control`) as HTMLElement;

    if (!isSSR) {
      control.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true }));
      expect(input.checked).toBe(true);
      expect(group.hasAttribute("data-checked")).toBe(true);
      expect(onChange).toHaveBeenCalledWith(true);
    }
  });

  it("should support controlled checked state via reactive Value", () => {
    const checked = createValue(false);
    const onChange = vi.fn((val: boolean) => checked(val));

    const root = setup(() => {
      const cb = createCheckbox({
        checked,
        onChange,
      });
      return cb.Root({}, [cb.Input({}), cb.Control({}), cb.Label({}, "Controlled")]);
    });

    const group = root.querySelector("[role='group']") as HTMLElement;
    const input = root.querySelector("input") as HTMLInputElement;

    const isChecked = isSSR ? input.hasAttribute("checked") : input.checked;
    expect(isChecked).toBe(false);

    if (!isSSR) {
      checked(true);
      expect(input.checked).toBe(true);
      expect(group.hasAttribute("data-checked")).toBe(true);

      checked(false);
      expect(input.checked).toBe(false);
      expect(group.hasAttribute("data-checked")).toBe(false);
    }
  });

  it("should support indeterminate state", () => {
    const root = setup(() => {
      const cb = createCheckbox({ indeterminate: true });
      return cb.Root({}, [cb.Input({}), cb.Control({}, cb.Indicator({}, "-")), cb.Label({}, "Select all")]);
    });

    const group = root.querySelector("[role='group']") as HTMLElement;
    const input = root.querySelector("input") as HTMLInputElement;
    const indicator = root.querySelector(`#${group.id}-indicator`);

    expect(group.hasAttribute("data-indeterminate")).toBe(true);
    expect(indicator).not.toBeNull();

    if (!isSSR) {
      expect(input.indeterminate).toBe(true);
    }
  });

  it("should guard against changes when disabled", () => {
    const onChange = vi.fn();
    const root = setup(() => {
      const cb = createCheckbox({ disabled: true, onChange });
      return cb.Root({}, [cb.Input({}), cb.Control({}), cb.Label({}, "Disabled Option")]);
    });

    const group = root.querySelector("[role='group']") as HTMLElement;
    const input = root.querySelector("input") as HTMLInputElement;
    const control = root.querySelector(`#${group.id}-control`) as HTMLElement;

    const isDisabled = isSSR ? input.hasAttribute("disabled") : input.disabled;
    expect(isDisabled).toBe(true);
    expect(group.hasAttribute("data-disabled")).toBe(true);

    if (!isSSR) {
      control.click();
      expect(input.checked).toBe(false);
      expect(onChange).not.toHaveBeenCalled();
    }
  });

  it("should guard against changes when readOnly", () => {
    const onChange = vi.fn();
    const root = setup(() => {
      const cb = createCheckbox({ readOnly: true, onChange });
      return cb.Root({}, [cb.Input({}), cb.Control({}), cb.Label({}, "Read Only Option")]);
    });

    const group = root.querySelector("[role='group']") as HTMLElement;
    const input = root.querySelector("input") as HTMLInputElement;
    const control = root.querySelector(`#${group.id}-control`) as HTMLElement;

    expect(group.hasAttribute("data-readonly")).toBe(true);
    expect(input.getAttribute("aria-readonly")).toBe("true");

    if (!isSSR) {
      control.click();
      expect(input.checked).toBe(false);
      expect(onChange).not.toHaveBeenCalled();
    }
  });

  it("should support validationState and error message linking", () => {
    const validationState = createValue<"valid" | "invalid" | undefined>("invalid");

    const root = setup(() => {
      const cb = createCheckbox({
        id: "validated-cb",
        validationState,
      });
      return cb.Root({}, [
        cb.Input({}),
        cb.Control({}),
        cb.Label({}, "Must accept"),
        cb.ErrorMessage({}, "You must accept this check to continue"),
      ]);
    });

    const group = root.querySelector("[role='group']") as HTMLElement;
    const input = root.querySelector("input") as HTMLInputElement;
    const errorMsg = root.querySelector("#validated-cb-error-message") as HTMLElement;

    expect(group.hasAttribute("data-invalid")).toBe(true);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(errorMsg).not.toBeNull();
    expect(input.getAttribute("aria-describedby")).toContain("validated-cb-error-message");
  });

  it("should support unified Checkbox helper", () => {
    const root = setup(() =>
      Checkbox({
        id: "unified-test",
        label: "I agree to the Terms of Service",
        description: "Review terms carefully before proceeding.",
        defaultChecked: true,
      }),
    );

    const input = root.querySelector("input") as HTMLInputElement;
    const label = root.querySelector("label") as HTMLLabelElement;
    const desc = root.querySelector("#unified-test-description") as HTMLElement;

    expect(input).not.toBeNull();
    expect(label).not.toBeNull();
    expect(desc).not.toBeNull();
    const isChecked = isSSR ? input.hasAttribute("checked") : input.checked;
    expect(isChecked).toBe(true);
    expect(label.textContent).toBe("I agree to the Terms of Service");
  });

  it("should support reactive forceMount on CheckboxIndicator", () => {
    let setForceMount!: (val: boolean) => void;

    const root = setup(() => {
      const forceMount = createValue(false);
      setForceMount = (val) => forceMount(val);

      const cb = createCheckbox({ defaultChecked: false });
      return cb.Root({}, [
        cb.Input({}),
        cb.Control({}, [cb.Indicator({ forceMount, id: "cb-indicator" })]),
        cb.Label({}, "Subscribe"),
      ]);
    });

    // Checkbox is unchecked and forceMount is false -> indicator is not in DOM
    expect(root.querySelector("#cb-indicator")).toBeNull();

    if (!isSSR) {
      setForceMount(true);
      expect(root.querySelector("#cb-indicator")).not.toBeNull();

      setForceMount(false);
      expect(root.querySelector("#cb-indicator")).toBeNull();
    }
  });

  it("should merge user ARIA props with FormControl ARIA props on CheckboxInput", () => {
    const root = setup(() =>
      Checkbox({
        id: "aria-cb",
        label: "Accept terms",
        description: "Required for signup",
        inputProps: {
          ariaLabel: "Custom aria label",
          ariaLabelledBy: "external-label",
          ariaDescribedBy: "external-desc",
          ariaErrorMessage: "external-err",
        },
      }),
    );

    const input = root.querySelector("input") as HTMLInputElement;
    expect(input.getAttribute("aria-label")).toBe("Custom aria label");
    expect(input.getAttribute("aria-labelledby")).toContain("external-label");
    expect(input.getAttribute("aria-labelledby")).toContain("aria-cb-label");
    expect(input.getAttribute("aria-labelledby")).toContain("aria-cb-input");
    expect(input.getAttribute("aria-describedby")).toContain("aria-cb-description");
    expect(input.getAttribute("aria-describedby")).toContain("external-desc");
    expect(input.getAttribute("aria-errormessage")).toBe("external-err");
  });

  it("should respect fieldId, custom Root/Input ids, and not leak hook options to DOM", () => {
    const root = setup(() => {
      const cb = createCheckbox({ id: "base-cb", fieldId: "custom-field-id" });
      return cb.Root(
        {
          id: "override-root-id",
          fieldId: "leaked-field-id",
          indeterminate: true,
        },
        [cb.Input(), cb.Control(), cb.Label({}, "Field ID test")],
      );
    });

    const group = root.querySelector("[role='group']") as HTMLElement;
    const input = root.querySelector("input") as HTMLInputElement;
    const label = root.querySelector("label") as HTMLLabelElement;

    expect(group.id).toBe("override-root-id");
    expect(group.hasAttribute("fieldid")).toBe(false);
    expect(group.hasAttribute("indeterminate")).toBe(false);
    expect(input.id).toBe("custom-field-id");
    expect(label.getAttribute("for")).toBe("custom-field-id");
  });

  it("should forward user refs without clobbering internal refs and compose event handlers", () => {
    const onControlClick = vi.fn();
    const onInputFocus = vi.fn();
    const onInputBlur = vi.fn();

    let userInputRef!: ReturnType<typeof createRef<HTMLInputElement>>;
    let userRootRef!: ReturnType<typeof createRef<HTMLDivElement>>;
    let userControlRef!: ReturnType<typeof createRef<HTMLDivElement>>;
    let cbRef!: ReturnType<typeof createCheckbox>;
    const root = setup(() => {
      userInputRef = createRef<HTMLInputElement>();
      userRootRef = createRef<HTMLDivElement>();
      userControlRef = createRef<HTMLDivElement>();
      const cb = createCheckbox({ id: "ref-cb" });
      cbRef = cb;
      return cb.Root({ ref: userRootRef }, [
        cb.Input({ ref: userInputRef, onfocus: onInputFocus, onblur: onInputBlur }),
        cb.Control({ ref: userControlRef, onclick: onControlClick }, [cb.Indicator({ forceMount: true }, "✓")]),
        cb.Label({}, "Ref test"),
      ]);
    });

    const group = root.querySelector("[role='group']") as HTMLDivElement;
    const input = root.querySelector("input") as HTMLInputElement;
    const control = root.querySelector("#ref-cb-control") as HTMLDivElement;

    expect(userRootRef()).toBe(group);
    expect(cbRef.rootRef()).toBe(group);
    expect(userInputRef()).toBe(input);
    expect(cbRef.inputRef()).toBe(input);
    expect(userControlRef()).toBe(control);
    expect(cbRef.controlRef()).toBe(control);

    if (!isSSR) {
      control.click();
      expect(onControlClick).toHaveBeenCalledTimes(1);
      expect(input.checked).toBe(true);
      expect(getDocument().activeElement).toBe(input);
      expect(onInputFocus).toHaveBeenCalledTimes(1);
      expect(cbRef.isFocused()).toBe(true);

      input.dispatchEvent(new FocusEvent("blur"));
      expect(onInputBlur).toHaveBeenCalledTimes(1);
      expect(cbRef.isFocused()).toBe(false);
    }
  });

  it("should support reactive className and falsy-but-defined labels in unified Checkbox", () => {
    const root = setup(() => {
      const cls = createValue("custom-cb-class");
      return Checkbox({
        id: "reactive-cls-cb",
        className: cls,
        label: 0,
        description: "",
      });
    });

    const group = root.querySelector("#reactive-cls-cb") as HTMLElement;
    const label = root.querySelector("#reactive-cls-cb-label") as HTMLLabelElement;
    const desc = root.querySelector("#reactive-cls-cb-description") as HTMLElement;

    expect(group.className).toBe("custom-cb-class");
    expect(label).not.toBeNull();
    expect(label.textContent).toBe("0");
    expect(desc).not.toBeNull();
  });

  if (!isSSR) {
    it("should pass axe accessibility checks", async () => {
      const root = setup(() =>
        Checkbox({
          id: "axe-checkbox-test",
          label: "Acceptable terms and conditions",
          description: "Checking this box indicates agreement.",
        }),
      );

      // @ts-expect-error vitest-axe types
      expect(await axe(root)).toHaveNoViolations();
    });
  }
});
