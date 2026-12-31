import { $, createRef, createValue, isValue, mount, type SeidrChild, unwrapValue } from "@fimbul-works/seidr";
import { describeDualMode } from "@fimbul-works/seidr/testing";
import { axe } from "vi-axe";
import { afterEach, expect, it, vi } from "vitest";
import { createPasswordField, PasswordField } from "./index.js";

describeDualMode("PasswordField", ({ getDocument, isSSR }) => {
  let target: HTMLElement;
  let unmount: () => void;

  afterEach(() => {
    unmount?.();
    target?.remove();
  });

  const setup = (factory: () => SeidrChild) => {
    target = getDocument().createElement("div");
    getDocument().body.appendChild(target);
    unmount = mount(factory, target);
    return target;
  };

  it("renders default masked password field with FormControl ARIA wiring and semantic attributes", () => {
    const root = setup(() =>
      PasswordField({
        label: "Password",
        description: "Must be at least 12 characters.",
        placeholder: "Enter password",
      }),
    );

    const group = root.querySelector('[role="group"]') as HTMLElement;
    const label = root.querySelector("label") as HTMLLabelElement;
    const control = root.querySelector('[data-part="Control"]') as HTMLElement;
    const input = root.querySelector("input") as HTMLInputElement;
    const trigger = root.querySelector("button") as HTMLButtonElement;
    const indicator = trigger.querySelector('[data-part="Indicator"]') as HTMLElement;
    const description = root.querySelector('[data-part="Description"]') as HTMLElement;

    expect(group.getAttribute("data-component")).toBe("PasswordField");
    expect(group.getAttribute("data-part")).toBe("Root");
    expect(label.getAttribute("data-component")).toBe("PasswordField");
    expect(label.getAttribute("data-part")).toBe("Label");
    expect(control.getAttribute("data-component")).toBe("PasswordField");
    expect(control.getAttribute("data-part")).toBe("Control");
    expect(input.getAttribute("data-component")).toBe("PasswordField");
    expect(input.getAttribute("data-part")).toBe("Input");
    expect(trigger.getAttribute("data-component")).toBe("PasswordField");
    expect(trigger.getAttribute("data-part")).toBe("Trigger");
    expect(indicator.getAttribute("data-component")).toBe("PasswordField");
    expect(indicator.getAttribute("data-part")).toBe("Indicator");
    expect(description.getAttribute("data-component")).toBe("PasswordField");
    expect(description.getAttribute("data-part")).toBe("Description");

    expect(input.type).toBe("password");
    expect(input.getAttribute("autocomplete")).toBe("current-password");
    expect(input.getAttribute("autocapitalize")).toBe("none");
    expect(String(input.getAttribute("spellcheck"))).toBe("false");
    expect(label.getAttribute("for")).toBe(input.id);
    expect(input.getAttribute("aria-labelledby")).toBe(label.id);
    expect(input.getAttribute("aria-describedby")).toBe(description.id);

    expect(trigger.type).toBe("button");
    expect(trigger.getAttribute("aria-pressed")).toBe("false");
    expect(trigger.getAttribute("aria-controls")).toBe(input.id);
    expect(trigger.getAttribute("aria-label")).toBe("Show password");
    expect(indicator.getAttribute("aria-hidden")).toBe("true");
    expect(indicator.textContent).toBe("Show");
    expect(group.hasAttribute("data-visible")).toBe(false);
    expect(trigger.hasAttribute("data-pressed")).toBe(false);
  });

  it("supports uncontrolled value, controlled static/reactive value, and Tier 2 Input value", () => {
    const onChangeSpy = vi.fn();

    const root1 = setup(() => {
      const pf = createPasswordField({ defaultValue: "secret", onChange: onChangeSpy });
      return pf.Root({}, [pf.Label({}, "Pass"), pf.Control({}, [pf.Input(), pf.Trigger()])]);
    });

    const input1 = root1.querySelector("input") as HTMLInputElement;
    expect(input1.value).toBe("secret");

    if (!isSSR) {
      input1.value = "secret2";
      input1.dispatchEvent(new Event("input", { bubbles: true }));
      expect(onChangeSpy).toHaveBeenCalledWith("secret2");
      expect(input1.value).toBe("secret2");
    }

    unmount();
    target.remove();

    let reactiveVal!: ReturnType<typeof createValue<string>>;
    const onReactiveChange = vi.fn((next: string) => reactiveVal(next));
    const root2 = setup(() => {
      reactiveVal = createValue("hunter2");
      return PasswordField({
        label: "Pass",
        value: reactiveVal,
        onChange: onReactiveChange,
      });
    });

    const input2 = root2.querySelector("input") as HTMLInputElement;
    expect(input2.value).toBe("hunter2");

    if (!isSSR) {
      input2.value = "hunter3";
      input2.dispatchEvent(new Event("input", { bubbles: true }));
      expect(onReactiveChange).toHaveBeenCalledWith("hunter3");
      expect(reactiveVal()).toBe("hunter3");
      expect(input2.value).toBe("hunter3");
    }

    unmount();
    target.remove();

    const staticSpy = vi.fn();
    const root3 = setup(() =>
      PasswordField({
        label: "Static",
        value: "fixed",
        onChange: staticSpy,
      }),
    );
    const input3 = root3.querySelector("input") as HTMLInputElement;
    expect(input3.value).toBe("fixed");

    if (!isSSR) {
      input3.value = "changed";
      input3.dispatchEvent(new Event("input", { bubbles: true }));
      expect(staticSpy).toHaveBeenCalledWith("changed");
      expect(input3.value).toBe("fixed");
    }
  });

  it("exposes live onInput and onChange callbacks and composes native oninput/onchange for weak-password warnings", () => {
    const onChangeSpy = vi.fn();
    const onInputSpy = vi.fn();
    const nativeInputSpy = vi.fn();
    const nativeChangeSpy = vi.fn();
    const root = setup(() => {
      const warning = createValue<string | undefined>(undefined);
      return PasswordField({
        label: "Password",
        onChange: onChangeSpy,
        onInput: (val, e) => {
          onInputSpy(val, e.type);
          warning(val.length < 8 ? "Weak password" : undefined);
        },
        validationState: warning.as((w) => (w ? "invalid" : undefined)),
        errorMessage: warning.as((w) => w ?? ""),
        inputProps: {
          oninput: nativeInputSpy,
          onchange: nativeChangeSpy,
        },
      });
    });

    const input = root.querySelector("input") as HTMLInputElement;
    expect(root.querySelector('[data-part="ErrorMessage"]')).toBeNull();

    if (isSSR) return;

    input.value = "abc";
    input.dispatchEvent(new Event("input", { bubbles: true }));

    expect(onChangeSpy).toHaveBeenCalledWith("abc");
    expect(onInputSpy).toHaveBeenCalledWith("abc", "input");
    expect(nativeInputSpy).toHaveBeenCalledTimes(1);
    expect(root.querySelector('[data-part="ErrorMessage"]')?.textContent).toBe("Weak password");

    input.dispatchEvent(new Event("change", { bubbles: true }));
    expect(nativeChangeSpy).toHaveBeenCalledTimes(1);

    input.value = "strong-passphrase-123";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    expect(root.querySelector('[data-part="ErrorMessage"]')).toBeNull();
  });

  it("respects preventDefault() in native oninput before updating PasswordField state", () => {
    const onChangeSpy = vi.fn();
    const onInputSpy = vi.fn();

    const root = setup(() =>
      PasswordField({
        label: "Password",
        defaultValue: "init",
        onChange: onChangeSpy,
        onInput: onInputSpy,
        inputProps: {
          oninput: (e) => e.preventDefault(),
        },
      }),
    );

    if (isSSR) return;

    const input = root.querySelector("input") as HTMLInputElement;
    input.value = "blocked";
    input.dispatchEvent(new Event("input", { bubbles: true, cancelable: true }));

    expect(onChangeSpy).not.toHaveBeenCalled();
    expect(onInputSpy).not.toHaveBeenCalled();
  });

  it("toggles between password and clear-text mode in place without remounting input", () => {
    const onVisibilityChange = vi.fn();
    let instance!: ReturnType<typeof createPasswordField>;

    const root = setup(() => {
      instance = createPasswordField({
        defaultValue: "secret",
        onVisibilityChange,
        translations: { showPassword: "Reveal secret", hidePassword: "Mask secret" },
      });
      return instance.Root({}, [
        instance.Label({}, "Secret"),
        instance.Control({}, [instance.Input(), instance.Trigger()]),
      ]);
    });

    const group = root.querySelector('[data-part="Root"]') as HTMLElement;
    const inputBefore = root.querySelector("input") as HTMLInputElement;
    const trigger = root.querySelector("button") as HTMLButtonElement;
    const indicator = trigger.querySelector('[data-part="Indicator"]') as HTMLElement;

    expect(inputBefore.type).toBe("password");
    expect(trigger.getAttribute("aria-label")).toBe("Reveal secret");

    if (isSSR) return;

    trigger.click();

    const inputAfter = root.querySelector("input") as HTMLInputElement;
    expect(inputAfter).toBe(inputBefore);
    expect(inputAfter.type).toBe("text");
    expect(inputAfter.value).toBe("secret");
    expect(unwrapValue(instance.isVisible)).toBe(true);
    expect(onVisibilityChange).toHaveBeenCalledWith(true);
    expect(trigger.getAttribute("aria-pressed")).toBe("true");
    expect(trigger.getAttribute("aria-label")).toBe("Mask secret");
    expect(trigger.getAttribute("data-pressed")).toBe("");
    expect(trigger.getAttribute("data-visible")).toBe("");
    expect(group.getAttribute("data-visible")).toBe("");
    expect(inputAfter.getAttribute("data-visible")).toBe("");
    expect(indicator.textContent).toBe("Hide");

    instance.toggleVisibility();
    expect(inputAfter.type).toBe("password");
    expect(onVisibilityChange).toHaveBeenCalledWith(false);
    expect(trigger.getAttribute("aria-pressed")).toBe("false");
    expect(trigger.getAttribute("aria-label")).toBe("Reveal secret");
    expect(group.hasAttribute("data-visible")).toBe(false);
  });

  it("supports controlled visibility, showToggle=false, and custom indicator content", () => {
    let visible!: ReturnType<typeof createValue<boolean>>;
    const onVisibilityChange = vi.fn((next: boolean) => visible(next));

    const root = setup(() => {
      visible = createValue(true);
      return PasswordField({
        label: "API Key",
        visible,
        onVisibilityChange,
        visibleContent: "EyeOff",
        hiddenContent: "EyeOn",
      });
    });

    const input = root.querySelector("input") as HTMLInputElement;
    const trigger = root.querySelector("button") as HTMLButtonElement;
    const indicator = trigger.querySelector('[data-part="Indicator"]') as HTMLElement;

    expect(input.type).toBe("text");
    expect(trigger.getAttribute("aria-pressed")).toBe("true");
    expect(indicator.textContent).toBe("EyeOff");

    if (!isSSR) {
      trigger.click();
      expect(onVisibilityChange).toHaveBeenCalledWith(false);
      expect(visible()).toBe(false);
      expect(input.type).toBe("password");
      expect(indicator.textContent).toBe("EyeOn");
    }

    unmount();
    target.remove();

    const rootNoToggle = setup(() =>
      PasswordField({
        label: "PIN",
        showToggle: false,
      }),
    );
    expect(rootNoToggle.querySelector("button")).toBeNull();
  });

  it("disables input and toggle trigger when disabled is true", () => {
    const onChangeSpy = vi.fn();
    const onVisibilityChange = vi.fn();

    const root = setup(() =>
      PasswordField({
        label: "Password",
        defaultValue: "secret",
        disabled: true,
        onChange: onChangeSpy,
        onVisibilityChange,
      }),
    );

    const input = root.querySelector("input") as HTMLInputElement;
    const trigger = root.querySelector("button") as HTMLButtonElement;

    expect(input.disabled).toBe(true);
    expect(trigger.disabled).toBe(true);
    expect(input.getAttribute("data-disabled")).toBe("");
    expect(trigger.getAttribute("data-disabled")).toBe("");

    if (isSSR) return;

    input.value = "other";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    trigger.click();

    expect(onChangeSpy).not.toHaveBeenCalled();
    expect(onVisibilityChange).not.toHaveBeenCalled();
    expect(input.value).toBe("secret");
    expect(input.type).toBe("password");
  });

  it("reverts back to type=password when readOnly toggles on and blocks toggling while readOnly", () => {
    let isReadOnly!: ReturnType<typeof createValue<boolean>>;
    const onVisibilityChange = vi.fn();
    const onChangeSpy = vi.fn();

    const root = setup(() => {
      isReadOnly = createValue(false);
      return PasswordField({
        label: "Token",
        defaultValue: "tok_123",
        readOnly: isReadOnly,
        onChange: onChangeSpy,
        onVisibilityChange,
      });
    });

    const input = root.querySelector("input") as HTMLInputElement;
    const trigger = root.querySelector("button") as HTMLButtonElement;

    expect(input.type).toBe("password");
    expect(trigger.disabled).toBe(false);

    if (isSSR) return;

    // Switch to clear-text mode while editable
    trigger.click();
    expect(input.type).toBe("text");
    expect(onVisibilityChange).toHaveBeenLastCalledWith(true);

    // Toggling readOnly to true must revert back to type="password" and disable the trigger
    isReadOnly(true);
    expect(input.type).toBe("password");
    expect(input.readOnly).toBe(true);
    expect(trigger.disabled).toBe(true);
    expect(trigger.getAttribute("aria-pressed")).toBe("false");
    expect(onVisibilityChange).toHaveBeenLastCalledWith(false);

    // Value edits and toggle clicks are blocked while readOnly
    input.value = "mutated";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    trigger.click();
    expect(onChangeSpy).not.toHaveBeenCalled();
    expect(input.value).toBe("tok_123");
    expect(input.type).toBe("password");

    // Turning readOnly back off keeps it masked as type="password"
    isReadOnly(false);
    expect(input.type).toBe("password");
    expect(trigger.disabled).toBe(false);
  });

  it("forces type=password on mount when readOnly=true even if defaultVisible or visible is true", () => {
    const root = setup(() =>
      PasswordField({
        label: "Locked",
        readOnly: true,
        defaultVisible: true,
      }),
    );

    const input = root.querySelector("input") as HTMLInputElement;
    const trigger = root.querySelector("button") as HTMLButtonElement;

    expect(input.type).toBe("password");
    expect(trigger.disabled).toBe(true);
    expect(trigger.getAttribute("aria-pressed")).toBe("false");
  });

  it("reverts back to type=password on form submit and restores defaults on form reset", () => {
    const onVisibilityChange = vi.fn();
    let instance!: ReturnType<typeof createPasswordField>;

    const root = setup(() => {
      instance = createPasswordField({
        name: "password",
        defaultValue: "initial",
        defaultVisible: false,
        onVisibilityChange,
      });

      return $(
        "form",
        {
          onsubmit: (e: Event) => e.preventDefault(),
        },
        [
          instance.Root({}, [
            instance.Label({}, "Password"),
            instance.Control({}, [instance.Input(), instance.Trigger()]),
          ]),
          $("button", { type: "submit" }, "Submit"),
          $("button", { type: "reset" }, "Reset"),
        ],
      );
    });

    if (isSSR) return;

    const form = root.querySelector("form") as HTMLFormElement;
    const input = root.querySelector("input") as HTMLInputElement;
    const trigger = root.querySelector('[data-part="Trigger"]') as HTMLButtonElement;

    // Edit value and reveal password
    input.value = "updated";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    trigger.click();
    expect(input.type).toBe("text");
    expect(unwrapValue(instance.isVisible)).toBe(true);

    // Submitting form reverts back to type="password" without clearing value
    form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    expect(input.type).toBe("password");
    expect(unwrapValue(instance.isVisible)).toBe(false);
    expect(input.value).toBe("updated");
    expect(onVisibilityChange).toHaveBeenLastCalledWith(false);

    // Reveal again, then reset form -> restores defaultValue and defaultVisible
    trigger.click();
    expect(input.type).toBe("text");
    form.reset();
    expect(input.value).toBe("initial");
    expect(input.type).toBe("password");
    expect(unwrapValue(instance.isVisible)).toBe(false);
  });

  it("preserves input focus and caret selection on pointer toggle while keeping focus on keyboard trigger activation", () => {
    const root = setup(() =>
      PasswordField({
        label: "Password",
        defaultValue: "abcdef",
      }),
    );

    if (isSSR) return;

    const input = root.querySelector("input") as HTMLInputElement;
    const trigger = root.querySelector("button") as HTMLButtonElement;

    input.focus();
    input.setSelectionRange(2, 4);
    expect(getDocument().activeElement).toBe(input);

    const pointerDown = new Event("pointerdown", { bubbles: true, cancelable: true });
    trigger.dispatchEvent(pointerDown);
    expect(pointerDown.defaultPrevented).toBe(true);

    trigger.click();
    expect(input.type).toBe("text");
    expect(getDocument().activeElement).toBe(input);
    expect(input.selectionStart).toBe(2);
    expect(input.selectionEnd).toBe(4);

    // Keyboard user tabs to trigger and activates it -> focus remains on trigger
    trigger.focus();
    trigger.click();
    expect(input.type).toBe("password");
    expect(getDocument().activeElement).toBe(trigger);
  });

  it("supports custom autocomplete, autocapitalize, spellcheck overrides and refs", () => {
    let rootRef!: ReturnType<typeof createRef<HTMLElement>>;
    let inputRef!: ReturnType<typeof createRef<HTMLInputElement>>;

    const root = setup(() => {
      rootRef = createRef<HTMLElement>();
      inputRef = createRef<HTMLInputElement>();
      return PasswordField({
        label: "New Password",
        autoComplete: "new-password",
        rootProps: { ref: rootRef },
        inputProps: {
          ref: inputRef,
          autocapitalize: "sentences",
          spellcheck: true,
        },
      });
    });

    const input = root.querySelector("input") as HTMLInputElement;
    expect(input.getAttribute("autocomplete")).toBe("new-password");
    expect(input.getAttribute("autocapitalize")).toBe("sentences");
    expect(String(input.getAttribute("spellcheck"))).toBe("true");
    expect(rootRef()).toBe(root.querySelector('[data-part="Root"]'));
    expect(inputRef()).toBe(input);
  });

  it("passes vitest-axe accessibility audit in masked, visible, and invalid states", async () => {
    if (isSSR) return;

    const validationState = createValue<"valid" | "invalid" | undefined>(undefined);
    const root = setup(() =>
      PasswordField({
        label: "Account Password",
        description: "Use at least 12 characters.",
        errorMessage: "Password is too weak.",
        validationState,
      }),
    );

    expect(await axe(root)).toHaveNoViolations();

    const trigger = root.querySelector("button") as HTMLButtonElement;
    trigger.click();
    expect(await axe(root)).toHaveNoViolations();

    validationState("invalid");
    expect(await axe(root)).toHaveNoViolations();
  });

  it("keeps static controlled value and visible unwrapped without allocating Values", () => {
    let staticInst!: ReturnType<typeof createPasswordField>;
    let uncontrolledInst!: ReturnType<typeof createPasswordField>;
    let writableInst!: ReturnType<typeof createPasswordField>;
    const valSource = createValue("secret");
    const visSource = createValue(true);

    setup(() => {
      staticInst = createPasswordField({ value: "fixed", visible: true, readOnly: false });
      uncontrolledInst = createPasswordField({ defaultValue: "init", defaultVisible: false });
      writableInst = createPasswordField({ value: valSource, visible: visSource });
      return staticInst.Root({}, [staticInst.Input({}), staticInst.Trigger({})]);
    });

    expect(isValue(staticInst.value)).toBe(false);
    expect(staticInst.value).toBe("fixed");
    expect(isValue(staticInst.isVisible)).toBe(false);
    expect(staticInst.isVisible).toBe(true);
    expect(isValue(staticInst.inputType)).toBe(false);
    expect(staticInst.inputType).toBe("text");

    expect(isValue(uncontrolledInst.value) && uncontrolledInst.value.isDerived).toBe(true);
    expect(isValue(uncontrolledInst.isVisible) && uncontrolledInst.isVisible.isDerived).toBe(true);

    expect(isValue(writableInst.value) && writableInst.value.isDerived).toBe(true);
    expect(isValue(writableInst.isVisible) && writableInst.isVisible.isDerived).toBe(true);
  });

  it("should overwrite dirty DOM input.value on controlled updates, setValue, and local value overrides", () => {
    if (isSSR) return;

    const controlled = createValue("initial");
    const root1 = setup(() =>
      PasswordField({
        label: "Controlled Password",
        value: controlled.as((v) => v),
        onChange: (v) => controlled(v),
      }),
    );

    const input1 = root1.querySelector("input") as HTMLInputElement;
    input1.value = "typed";
    input1.dispatchEvent(new Event("input", { bubbles: true }));
    expect(input1.value).toBe("typed");

    controlled("NewPass");
    expect(input1.value).toBe("NewPass");

    controlled("");
    expect(input1.value).toBe("");

    unmount?.();
    unmount = undefined;
    target?.remove();

    let pf!: ReturnType<typeof createPasswordField>;
    const root2 = setup(() => {
      pf = createPasswordField({ defaultValue: "seed" });
      return pf.Root({}, [pf.Label({}, "Uncontrolled"), pf.Input({})]);
    });

    const input2 = root2.querySelector("input") as HTMLInputElement;
    input2.value = "dirty";
    input2.dispatchEvent(new Event("input", { bubbles: true }));
    expect(input2.value).toBe("dirty");

    pf.setValue("reset-value");
    expect(input2.value).toBe("reset-value");

    unmount?.();
    unmount = undefined;
    target?.remove();

    const localVal = createValue("local-start");
    const root3 = setup(() => {
      const localPf = createPasswordField({});
      return localPf.Root({}, [localPf.Label({}, "Local Override"), localPf.Input({ value: localVal })]);
    });

    const input3 = root3.querySelector("input") as HTMLInputElement;
    input3.value = "local-dirty";
    input3.dispatchEvent(new Event("input", { bubbles: true }));
    expect(input3.value).toBe("local-dirty");

    localVal("local-updated");
    expect(input3.value).toBe("local-updated");
  });
});
