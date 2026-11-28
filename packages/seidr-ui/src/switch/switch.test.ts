import { createComponent, createRef, createValue, mount, type SeidrChild } from "@fimbul-works/seidr";
import { describeDualMode } from "@fimbul-works/seidr/testing";
import { afterEach, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import type { ValidationState } from "../form-control/types.js";
import { createSwitch, Switch } from "./index.js";

describeDualMode("Switch", ({ getDocument, isSSR }) => {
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

  it("should generate default ids and aria attributes", () => {
    const root = setup(() => {
      const sw = createSwitch();
      return sw.Root({}, [sw.Input({}), sw.Control({}, sw.Thumb({})), sw.Label({}, "Airplane Mode")]);
    });

    const group = root.querySelector("[role='group']") as HTMLElement;
    const input = root.querySelector("input") as HTMLInputElement;
    const control = root.querySelector(`#${group.id}-control`) as HTMLElement;
    const thumb = root.querySelector(`#${group.id}-thumb`) as HTMLElement;
    const label = root.querySelector("label") as HTMLLabelElement;

    expect(group).not.toBeNull();
    expect(input).not.toBeNull();
    expect(control).not.toBeNull();
    expect(thumb).not.toBeNull();
    expect(label).not.toBeNull();

    expect(group.getAttribute("data-component")).toBe("Switch");
    expect(group.getAttribute("data-part")).toBe("Root");
    expect(control.getAttribute("data-component")).toBe("Switch");
    expect(control.getAttribute("data-part")).toBe("Control");
    expect(thumb.getAttribute("data-component")).toBe("Switch");
    expect(thumb.getAttribute("data-part")).toBe("Thumb");
    expect(input.getAttribute("data-component")).toBe("Switch");
    expect(input.getAttribute("data-part")).toBe("Input");
    expect(label.getAttribute("data-component")).toBe("Switch");
    expect(label.getAttribute("data-part")).toBe("Label");

    expect(input.id).toBe(`${group.id}-input`);
    expect(input.getAttribute("type")).toBe("checkbox");
    expect(input.getAttribute("role")).toBe("switch");

    const val = isSSR ? input.getAttribute("value") : input.value;
    expect(val).toBe("on");
    expect(label.getAttribute("for")).toBe(input.id);

    const isChecked = isSSR ? input.hasAttribute("checked") : input.checked;
    expect(isChecked).toBe(false);
    expect(input.getAttribute("aria-checked")).toBe("false");
  });

  it("should support custom ids", () => {
    const root = setup(() => {
      const sw = createSwitch({ id: "my-custom-sw" });
      return sw.Root({}, [sw.Input({}), sw.Control({}, sw.Thumb({})), sw.Label({}, "Custom Switch")]);
    });

    const group = root.querySelector("#my-custom-sw");
    const input = root.querySelector("#my-custom-sw-input");
    const control = root.querySelector("#my-custom-sw-control");
    const thumb = root.querySelector("#my-custom-sw-thumb");
    const label = root.querySelector("#my-custom-sw-label");

    expect(group).not.toBeNull();
    expect(input).not.toBeNull();
    expect(control).not.toBeNull();
    expect(thumb).not.toBeNull();
    expect(label).not.toBeNull();
  });

  it("should support custom name and value", () => {
    const root = setup(() => {
      const sw = createSwitch({ name: "airplane-mode", value: "active" });
      return sw.Root({}, [sw.Input({}), sw.Control({}, sw.Thumb({}))]);
    });

    const input = root.querySelector("input") as HTMLInputElement;
    const name = isSSR ? input.getAttribute("name") : input.name;
    const value = isSSR ? input.getAttribute("value") : input.value;
    expect(name).toBe("airplane-mode");
    expect(value).toBe("active");
  });

  it("should support defaultChecked: true", () => {
    const root = setup(() => {
      const sw = createSwitch({ defaultChecked: true });
      return sw.Root({}, [sw.Input({}), sw.Control({}, sw.Thumb({})), sw.Label({}, "Airplane Mode")]);
    });

    const group = root.querySelector("[role='group']") as HTMLElement;
    const input = root.querySelector("input") as HTMLInputElement;
    const control = root.querySelector(`#${group.id}-control`) as HTMLElement;
    const thumb = root.querySelector(`#${group.id}-thumb`) as HTMLElement;

    const isChecked = isSSR ? input.hasAttribute("checked") : input.checked;
    expect(isChecked).toBe(true);
    expect(input.getAttribute("aria-checked")).toBe("true");

    expect(group.hasAttribute("data-checked")).toBe(true);
    expect(control.hasAttribute("data-checked")).toBe(true);
    expect(thumb.hasAttribute("data-checked")).toBe(true);
  });

  it("should toggle checked state when clicking the control or input", () => {
    const onChange = vi.fn();
    const root = setup(() => {
      const sw = createSwitch({ onChange });
      return sw.Root({}, [sw.Input({}), sw.Control({}, sw.Thumb({})), sw.Label({}, "Airplane Mode")]);
    });

    const group = root.querySelector("[role='group']") as HTMLElement;
    const input = root.querySelector("input") as HTMLInputElement;
    const control = root.querySelector(`#${group.id}-control`) as HTMLElement;
    const thumb = root.querySelector(`#${group.id}-thumb`) as HTMLElement;

    const isChecked = isSSR ? input.hasAttribute("checked") : input.checked;
    expect(isChecked).toBe(false);
    expect(input.getAttribute("aria-checked")).toBe("false");
    expect(control.hasAttribute("data-checked")).toBe(false);

    if (!isSSR) {
      // Click control to turn ON
      control.click();
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(true);

      expect(input.checked).toBe(true);
      expect(input.getAttribute("aria-checked")).toBe("true");
      expect(control.hasAttribute("data-checked")).toBe(true);
      expect(thumb.hasAttribute("data-checked")).toBe(true);
      expect(getDocument().activeElement).toBe(input);

      // Click control again to turn OFF
      control.click();
      expect(onChange).toHaveBeenCalledTimes(2);
      expect(onChange).toHaveBeenCalledWith(false);

      expect(input.checked).toBe(false);
      expect(input.getAttribute("aria-checked")).toBe("false");
      expect(control.hasAttribute("data-checked")).toBe(false);
      expect(thumb.hasAttribute("data-checked")).toBe(false);
    }
  });

  it("should toggle when pressing Space on the control", () => {
    const onChange = vi.fn();
    const root = setup(() => {
      const sw = createSwitch({ onChange });
      return sw.Root({}, [sw.Input({}), sw.Control({}, sw.Thumb({})), sw.Label({}, "Airplane Mode")]);
    });

    const group = root.querySelector("[role='group']") as HTMLElement;
    const input = root.querySelector("input") as HTMLInputElement;
    const control = root.querySelector(`#${group.id}-control`) as HTMLElement;

    if (!isSSR) {
      const event = new KeyboardEvent("keydown", { key: " ", bubbles: true });
      control.dispatchEvent(event);

      expect(onChange).toHaveBeenCalledWith(true);
      expect(input.checked).toBe(true);
      expect(input.getAttribute("aria-checked")).toBe("true");
    }
  });

  it("should support controlled checked state via reactive Value", () => {
    let toggleVal: (v: boolean) => void;

    const root = setup(() => {
      const checkedVal = createValue(false);
      toggleVal = (v: boolean) => checkedVal(v);

      const sw = createSwitch({ checked: checkedVal });
      return sw.Root({}, [sw.Input({}), sw.Control({}, sw.Thumb({})), sw.Label({}, "Controlled Switch")]);
    });

    const input = root.querySelector("input") as HTMLInputElement;
    const isCheckedInit = isSSR ? input.hasAttribute("checked") : input.checked;
    expect(isCheckedInit).toBe(false);
    expect(input.getAttribute("aria-checked")).toBe("false");

    if (!isSSR) {
      toggleVal!(true);
      expect(input.checked).toBe(true);
      expect(input.getAttribute("aria-checked")).toBe("true");
    }
  });

  it("should guard against changes when disabled", () => {
    const onChange = vi.fn();
    const root = setup(() => {
      const sw = createSwitch({ disabled: true, onChange });
      return sw.Root({}, [sw.Input({}), sw.Control({}, sw.Thumb({})), sw.Label({}, "Airplane Mode")]);
    });

    const group = root.querySelector("[role='group']") as HTMLElement;
    const input = root.querySelector("input") as HTMLInputElement;
    const control = root.querySelector(`#${group.id}-control`) as HTMLElement;

    const isDisabled = isSSR ? input.hasAttribute("disabled") : input.disabled;
    expect(isDisabled).toBe(true);
    expect(input.getAttribute("aria-disabled")).toBe("true");
    expect(group.hasAttribute("data-disabled")).toBe(true);
    expect(control.hasAttribute("data-disabled")).toBe(true);

    if (!isSSR) {
      control.click();
      expect(onChange).not.toHaveBeenCalled();
      expect(input.checked).toBe(false);
    }
  });

  it("should guard against changes when readOnly", () => {
    const onChange = vi.fn();
    const root = setup(() => {
      const sw = createSwitch({ readOnly: true, onChange });
      return sw.Root({}, [sw.Input({}), sw.Control({}, sw.Thumb({})), sw.Label({}, "Airplane Mode")]);
    });

    const group = root.querySelector("[role='group']") as HTMLElement;
    const input = root.querySelector("input") as HTMLInputElement;
    const control = root.querySelector(`#${group.id}-control`) as HTMLElement;

    const isReadOnly = isSSR ? input.hasAttribute("readonly") : input.readOnly;
    expect(isReadOnly).toBe(true);
    expect(input.getAttribute("aria-readonly")).toBe("true");
    expect(group.hasAttribute("data-readonly")).toBe(true);
    expect(control.hasAttribute("data-readonly")).toBe(true);

    if (!isSSR) {
      control.click();
      expect(onChange).not.toHaveBeenCalled();
      expect(input.checked).toBe(false);
    }
  });

  it("should support validationState and error message linking", () => {
    let setValidation: (state: ValidationState | undefined) => void;

    const root = setup(() => {
      const valState = createValue<ValidationState | undefined>("invalid");
      setValidation = (state) => valState(state);

      const sw = createSwitch({ validationState: valState });
      return sw.Root({}, [
        sw.Input({}),
        sw.Control({}, sw.Thumb({})),
        sw.Label({}, "Activate Account"),
        sw.ErrorMessage({}, "Account activation must be enabled."),
      ]);
    });

    const group = root.querySelector("[role='group']") as HTMLElement;
    const input = root.querySelector("input") as HTMLInputElement;
    const errorMsg = root.querySelector(`#${group.id}-error-message`) as HTMLElement;

    expect(group.hasAttribute("data-invalid")).toBe(true);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toBe(errorMsg.id);

    if (!isSSR) {
      setValidation!("valid");
      expect(group.hasAttribute("data-invalid")).toBe(false);
      expect(group.hasAttribute("data-valid")).toBe(true);
      expect(input.hasAttribute("aria-invalid")).toBe(false);
      expect(input.getAttribute("aria-describedby")).toBeNull();
    }
  });

  it("should support unified Switch helper", () => {
    const root = setup(() =>
      Switch({
        id: "unified-sw",
        label: "Wi-Fi",
        description: "Connect to available wireless networks",
        defaultChecked: true,
      }),
    );

    const group = root.querySelector("#unified-sw") as HTMLElement;
    const input = root.querySelector("#unified-sw-input") as HTMLInputElement;
    const label = root.querySelector("#unified-sw-label") as HTMLLabelElement;
    const desc = root.querySelector("#unified-sw-description") as HTMLElement;
    const thumb = root.querySelector("#unified-sw-thumb") as HTMLElement;

    expect(group).not.toBeNull();
    expect(input).not.toBeNull();
    expect(label).not.toBeNull();
    expect(desc).not.toBeNull();
    expect(thumb).not.toBeNull();

    expect(label.textContent).toBe("Wi-Fi");
    expect(desc.textContent).toBe("Connect to available wireless networks");
    expect(input.getAttribute("aria-describedby")).toBe(desc.id);

    const isChecked = isSSR ? input.hasAttribute("checked") : input.checked;
    expect(isChecked).toBe(true);
  });

  it("should merge user ARIA props with FormControl ARIA props on SwitchInput", () => {
    const root = setup(() =>
      Switch({
        id: "aria-sw",
        label: "Dark Mode",
        description: "Toggle color scheme",
        inputProps: {
          ariaLabel: "Custom switch label",
          ariaLabelledBy: "external-sw-label",
          ariaDescribedBy: "external-sw-desc",
          ariaErrorMessage: "external-sw-err",
        },
      }),
    );

    const input = root.querySelector("input") as HTMLInputElement;
    expect(input.getAttribute("aria-label")).toBe("Custom switch label");
    expect(input.getAttribute("aria-labelledby")).toContain("external-sw-label");
    expect(input.getAttribute("aria-labelledby")).toContain("aria-sw-label");
    expect(input.getAttribute("aria-labelledby")).toContain("aria-sw-input");
    expect(input.getAttribute("aria-describedby")).toContain("aria-sw-description");
    expect(input.getAttribute("aria-describedby")).toContain("external-sw-desc");
    expect(input.getAttribute("aria-errormessage")).toBe("external-sw-err");
  });

  it("should respect fieldId, custom Root/Input ids, and not leak hook options to DOM", () => {
    const root = setup(() => {
      const sw = createSwitch({ id: "base-sw", fieldId: "custom-sw-field" });
      return sw.Root(
        {
          id: "override-sw-root",
          fieldId: "leaked-sw-field",
          defaultChecked: true,
        },
        [sw.Input(), sw.Control({}, sw.Thumb()), sw.Label({}, "Field ID switch")],
      );
    });

    const group = root.querySelector("[role='group']") as HTMLElement;
    const input = root.querySelector("input") as HTMLInputElement;
    const label = root.querySelector("label") as HTMLLabelElement;

    expect(group.id).toBe("override-sw-root");
    expect(group.hasAttribute("fieldid")).toBe(false);
    expect(group.hasAttribute("defaultchecked")).toBe(false);
    expect(input.id).toBe("custom-sw-field");
    expect(label.getAttribute("for")).toBe("custom-sw-field");
  });

  it("should forward user refs without clobbering internal refs and compose event handlers", () => {
    const onControlClick = vi.fn();
    const onInputFocus = vi.fn();
    const onInputBlur = vi.fn();

    let userInputRef!: ReturnType<typeof createRef<HTMLInputElement>>;
    let userRootRef!: ReturnType<typeof createRef<HTMLDivElement>>;
    let userControlRef!: ReturnType<typeof createRef<HTMLDivElement>>;
    let userThumbRef!: ReturnType<typeof createRef<HTMLDivElement>>;
    let swRef!: ReturnType<typeof createSwitch>;
    const root = setup(() => {
      userInputRef = createRef<HTMLInputElement>();
      userRootRef = createRef<HTMLDivElement>();
      userControlRef = createRef<HTMLDivElement>();
      userThumbRef = createRef<HTMLDivElement>();
      const sw = createSwitch({ id: "ref-sw" });
      swRef = sw;
      return sw.Root({ ref: userRootRef }, [
        sw.Input({ ref: userInputRef, onfocus: onInputFocus, onblur: onInputBlur }),
        sw.Control({ ref: userControlRef, onclick: onControlClick }, sw.Thumb({ ref: userThumbRef })),
        sw.Label({}, "Ref switch"),
      ]);
    });

    const group = root.querySelector("[role='group']") as HTMLDivElement;
    const input = root.querySelector("input") as HTMLInputElement;
    const control = root.querySelector("#ref-sw-control") as HTMLDivElement;
    const thumb = root.querySelector("#ref-sw-thumb") as HTMLDivElement;

    expect(userRootRef()).toBe(group);
    expect(swRef.rootRef()).toBe(group);
    expect(userInputRef()).toBe(input);
    expect(swRef.inputRef()).toBe(input);
    expect(userControlRef()).toBe(control);
    expect(swRef.controlRef()).toBe(control);
    expect(userThumbRef()).toBe(thumb);
    expect(swRef.thumbRef()).toBe(thumb);

    if (!isSSR) {
      control.click();
      expect(onControlClick).toHaveBeenCalledTimes(1);
      expect(input.checked).toBe(true);
      expect(input.getAttribute("aria-checked")).toBe("true");
      expect(getDocument().activeElement).toBe(input);
      expect(onInputFocus).toHaveBeenCalledTimes(1);
      expect(swRef.isFocused()).toBe(true);

      input.dispatchEvent(new FocusEvent("blur"));
      expect(onInputBlur).toHaveBeenCalledTimes(1);
      expect(swRef.isFocused()).toBe(false);
    }
  });

  it("should support reactive className and falsy-but-defined labels in unified Switch", () => {
    const root = setup(() => {
      const cls = createValue("custom-sw-class");
      return Switch({
        id: "reactive-cls-sw",
        className: cls,
        label: 0,
        description: "",
      });
    });

    const group = root.querySelector("#reactive-cls-sw") as HTMLElement;
    const label = root.querySelector("#reactive-cls-sw-label") as HTMLLabelElement;
    const desc = root.querySelector("#reactive-cls-sw-description") as HTMLElement;

    expect(group.className).toBe("custom-sw-class");
    expect(label).not.toBeNull();
    expect(label.textContent).toBe("0");
    expect(desc).not.toBeNull();
  });

  it("should pass axe accessibility checks", async () => {
    if (isSSR) return; // Axe requires full DOM

    const root = setup(() =>
      Switch({
        id: "accessible-sw",
        label: "Bluetooth",
        description: "Visible to nearby devices",
      }),
    );

    // @ts-expect-error vitest-axe types
    expect(await axe(root)).toHaveNoViolations();
  });
});
