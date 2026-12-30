import { $, createRef, createValue, isValue, mount, type SeidrChild } from "@fimbul-works/seidr";
import { describeDualMode } from "@fimbul-works/seidr/testing";
import { axe } from "vi-axe";
import { afterEach, expect, it, vi } from "vitest";
import { createTextField, TextField } from "./index.js";

describeDualMode("TextField", ({ getDocument, isSSR }) => {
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

  it("can have a default value and updates on input (uncontrolled)", () => {
    const onChangeSpy = vi.fn();

    const root = setup(() => {
      const field = createTextField({ defaultValue: "cat", onChange: onChangeSpy });
      return field.Root({}, [field.Label({}, "Favorite Pet"), field.Input()]);
    });

    const input = root.querySelector("input") as HTMLInputElement;
    const label = root.querySelector("label") as HTMLLabelElement;

    expect(input).not.toBeNull();
    expect(label).not.toBeNull();
    expect(input.value).toBe("cat");
    expect(label.getAttribute("for")).toBe(input.id);
    expect(input.getAttribute("aria-labelledby")).toBe(label.id);

    if (isSSR) return;

    input.value = "cats";
    input.dispatchEvent(new Event("input", { bubbles: true }));

    expect(onChangeSpy).toHaveBeenCalledWith("cats");
    expect(input.value).toBe("cats");
  });

  it("value can be controlled with static value", () => {
    const onChangeSpy = vi.fn();

    const root = setup(() =>
      TextField({
        value: "cat",
        onChange: onChangeSpy,
        label: "Favorite Pet",
      }),
    );

    const input = root.querySelector("input") as HTMLInputElement;
    expect(input.value).toBe("cat");

    if (isSSR) return;

    input.value = "cats";
    input.dispatchEvent(new Event("input", { bubbles: true }));

    expect(onChangeSpy).toHaveBeenCalledWith("cats");
    // "cat" because value prop is static controlled
    expect(input.value).toBe("cat");
  });

  it("value can be controlled with reactive Value", () => {
    const reactiveVal = createValue("dog");
    const onChangeSpy = vi.fn((next: string) => reactiveVal(next));

    const root = setup(() =>
      TextField({
        value: reactiveVal,
        onChange: onChangeSpy,
        label: "Pet",
      }),
    );

    const input = root.querySelector("input") as HTMLInputElement;
    expect(input.value).toBe("dog");

    if (isSSR) return;

    input.value = "dogs";
    input.dispatchEvent(new Event("input", { bubbles: true }));

    expect(onChangeSpy).toHaveBeenCalledWith("dogs");
    expect(reactiveVal()).toBe("dogs");
    expect(input.value).toBe("dogs");
  });

  it("value can be controlled directly on Tier 2 Input subcomponent", () => {
    const reactiveVal = createValue("initial");

    const root = setup(() => {
      const field = createTextField();
      return field.Root({}, [field.Label({}, "Pet"), field.Input({ value: reactiveVal })]);
    });

    const input = root.querySelector("input") as HTMLInputElement;
    expect(input.value).toBe("initial");

    if (isSSR) return;

    input.value = "updated";
    input.dispatchEvent(new Event("input", { bubbles: true }));

    expect(reactiveVal()).toBe("updated");
    expect(input.value).toBe("updated");
  });

  it("supports controlled name attribute", () => {
    const root = setup(() =>
      TextField({
        name: "favorite-pet",
        label: "Favorite Pet",
      }),
    );

    const input = root.querySelector("input") as HTMLInputElement;
    expect(input.getAttribute("name")).toBe("favorite-pet");
  });

  it("supports visible label and auto-associates for and aria-labelledby", () => {
    const root = setup(() =>
      TextField({
        label: "Username",
      }),
    );

    const input = root.querySelector("input") as HTMLInputElement;
    const label = root.querySelector("label") as HTMLLabelElement;

    expect(input.getAttribute("aria-labelledby")).toBe(label.id);
    expect(label.getAttribute("for")).toBe(input.id);
  });

  it("supports explicit aria-labelledby and combines with visible label", () => {
    const root = setup(() => {
      const field = createTextField();
      return field.Root({}, [field.Label({}, "Visible Label"), field.Input({ ariaLabelledBy: "custom-id" })]);
    });

    const input = root.querySelector("input") as HTMLInputElement;
    const label = root.querySelector("label") as HTMLLabelElement;

    expect(input.getAttribute("aria-labelledby")).toBe(`custom-id ${label.id}`);
  });

  it("combines aria-labelledby if visible label and aria-label are both provided", () => {
    const root = setup(() => {
      const field = createTextField();
      return field.Root({}, [
        field.Label({}, "Visible Label"),
        field.Input({ ariaLabel: "Explicit Label", ariaLabelledBy: "custom-id" }),
      ]);
    });

    const input = root.querySelector("input") as HTMLInputElement;
    const label = root.querySelector("label") as HTMLLabelElement;

    expect(input.getAttribute("aria-labelledby")).toBe(`custom-id ${label.id} ${input.id}`);
  });

  it("supports visible description and links via aria-describedby", () => {
    const root = setup(() =>
      TextField({
        label: "Password",
        description: "Must be at least 8 characters",
      }),
    );

    const input = root.querySelector("input") as HTMLInputElement;
    const description = root.querySelector("[data-part='Description']") as HTMLElement;

    expect(description).not.toBeNull();
    expect(input.getAttribute("aria-describedby")).toBe(description.id);
  });

  it("combines explicit aria-describedby with visible description", () => {
    const root = setup(() => {
      const field = createTextField();
      return field.Root({}, [field.Input({ "aria-describedby": "extra-help" }), field.Description({}, "Help text")]);
    });

    const input = root.querySelector("input") as HTMLInputElement;
    const description = root.querySelector("[data-part='Description']") as HTMLElement;

    expect(input.getAttribute("aria-describedby")).toBe(`${description.id} extra-help`);
  });

  it("supports visible error message when invalid and includes in aria-describedby", () => {
    const root = setup(() =>
      TextField({
        validationState: "invalid",
        label: "Email",
        errorMessage: "Please enter a valid email",
      }),
    );

    const input = root.querySelector("input") as HTMLInputElement;
    const errorMessage = root.querySelector("[data-part='ErrorMessage']") as HTMLElement;

    expect(errorMessage).not.toBeNull();
    expect(input.getAttribute("aria-describedby")).toBe(errorMessage.id);
    expect(input.getAttribute("aria-invalid")).toBe("true");
  });

  it("does not describe by error message when valid", () => {
    const root = setup(() =>
      TextField({
        validationState: "valid",
        label: "Email",
        errorMessage: "Error",
      }),
    );

    const input = root.querySelector("input") as HTMLInputElement;
    expect(input.hasAttribute("aria-describedby")).toBe(false);
    expect(input.hasAttribute("aria-invalid")).toBe(false);
  });

  it("combines description and error message in aria-describedby when invalid", () => {
    const root = setup(() =>
      TextField({
        validationState: "invalid",
        label: "Username",
        description: "Your handle",
        errorMessage: "Username already taken",
      }),
    );

    const input = root.querySelector("input") as HTMLInputElement;
    const description = root.querySelector("[data-part='Description']") as HTMLElement;
    const errorMessage = root.querySelector("[data-part='ErrorMessage']") as HTMLElement;

    expect(input.getAttribute("aria-describedby")).toBe(`${description.id} ${errorMessage.id}`);
  });

  it("sets data-* attributes for form-control validation states", () => {
    const root = setup(() =>
      TextField({
        validationState: "invalid",
        required: true,
        disabled: true,
        readOnly: true,
        label: "Test",
      }),
    );

    const rootEl = root.querySelector("[data-part='Root']") as HTMLElement;
    const input = root.querySelector("input") as HTMLInputElement;

    for (const el of [rootEl, input]) {
      expect(el.hasAttribute("data-invalid")).toBe(true);
      expect(el.hasAttribute("data-required")).toBe(true);
      expect(el.hasAttribute("data-disabled")).toBe(true);
      expect(el.hasAttribute("data-readonly")).toBe(true);
    }

    expect(input.getAttribute("required")).toBe("");
    expect(input.getAttribute("disabled")).toBe("");
    expect(input.getAttribute("readonly")).toBe("");
    expect(input.getAttribute("aria-required")).toBe("true");
    expect(input.getAttribute("aria-disabled")).toBe("true");
    expect(input.getAttribute("aria-readonly")).toBe("true");
  });

  it("supports multi-line textarea with submitOnEnter", () => {
    const root = setup(() =>
      TextField({
        multiline: true,
        submitOnEnter: true,
        label: "Comments",
      }),
    );

    const textarea = root.querySelector("textarea") as HTMLTextAreaElement;
    expect(textarea).not.toBeNull();
    expect(textarea.getAttribute("data-part")).toBe("TextArea");
    expect(textarea.getAttribute("aria-multiline")).toBe("false");
  });

  it("supports multi-line textarea without submitOnEnter (normal multiline)", () => {
    const root = setup(() =>
      TextField({
        multiline: true,
        label: "Bio",
      }),
    );

    const textarea = root.querySelector("textarea") as HTMLTextAreaElement;
    expect(textarea).not.toBeNull();
    expect(textarea.hasAttribute("aria-multiline")).toBe(false);
  });

  it("supports form reset restoring defaultValue", () => {
    if (isSSR) return;

    let formEl!: HTMLFormElement;
    const root = setup(() => {
      const form = $("form", {}, [
        TextField({
          defaultValue: "initial-text",
          label: "Feedback",
        }),
      ]);
      formEl = form;
      return form;
    });

    const input = root.querySelector("input") as HTMLInputElement;
    expect(input.value).toBe("initial-text");

    input.value = "edited-text";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    expect(input.value).toBe("edited-text");

    formEl.reset();
    expect(input.value).toBe("initial-text");
  });

  it("passes axe accessibility checks in client mode", async () => {
    if (isSSR) return;

    const root = setup(() =>
      TextField({
        label: "First Name",
        description: "Please enter your legal first name.",
        placeholder: "e.g. Jane",
      }),
    );

    expect(await axe(root)).toHaveNoViolations();
  });

  it("does not leak the `as` prop to DOM attributes on Input or TextArea", () => {
    const root = setup(() => {
      const f1 = createTextField();
      const f2 = createTextField();
      return $("div", {}, [f1.Root({}, [f1.Input({ as: "input" })]), f2.Root({}, [f2.TextArea({ as: "textarea" })])]);
    });

    const input = root.querySelector("input") as HTMLInputElement;
    const textarea = root.querySelector("textarea") as HTMLTextAreaElement;

    expect(input.hasAttribute("as")).toBe(false);
    expect(textarea.hasAttribute("as")).toBe(false);
  });

  it("forwards ariaLabel and ariaErrorMessage on Input and TextArea", () => {
    const root = setup(() => {
      const f1 = createTextField();
      const f2 = createTextField();
      return $("div", {}, [
        f1.Root({}, [f1.Input({ ariaLabel: "Search query", ariaErrorMessage: "search-err" })]),
        f2.Root({}, [f2.TextArea({ "aria-label": "Comments", "aria-errormessage": "comments-err" })]),
      ]);
    });

    const input = root.querySelector("input") as HTMLInputElement;
    const textarea = root.querySelector("textarea") as HTMLTextAreaElement;

    expect(input.getAttribute("aria-label")).toBe("Search query");
    expect(input.getAttribute("aria-errormessage")).toBe("search-err");
    expect(textarea.getAttribute("aria-label")).toBe("Comments");
    expect(textarea.getAttribute("aria-errormessage")).toBe("comments-err");
  });

  it("registers custom id on Input and associates Label htmlFor", () => {
    const root = setup(() => {
      const field = createTextField();
      return field.Root({}, [field.Label({}, "Custom"), field.Input({ id: "my-custom-input" })]);
    });

    const input = root.querySelector("input") as HTMLInputElement;
    const label = root.querySelector("label") as HTMLLabelElement;

    expect(input.id).toBe("my-custom-input");
    expect(label.getAttribute("for")).toBe("my-custom-input");
  });

  it("handles controlled DerivedValue without throwing", () => {
    if (isSSR) return;

    const source = createValue("hello");
    const derived = source.as((v) => v.toUpperCase());
    const onChangeSpy = vi.fn((next: string) => source(next));

    const root = setup(() =>
      TextField({
        value: derived,
        onChange: onChangeSpy,
        label: "Uppercase",
      }),
    );

    const input = root.querySelector("input") as HTMLInputElement;
    expect(input.value).toBe("HELLO");

    input.value = "world";
    input.dispatchEvent(new Event("input", { bubbles: true }));

    expect(onChangeSpy).toHaveBeenCalledWith("world");
    expect(source()).toBe("world");
    expect(input.value).toBe("WORLD");
  });

  it("synchronizes local disabled, readOnly, and required overrides with ARIA and dataset", () => {
    const root = setup(() => {
      const field = createTextField({ defaultValue: "abc" });
      return field.Root({}, [field.Input({ disabled: true, readOnly: true, required: true })]);
    });

    const input = root.querySelector("input") as HTMLInputElement;
    expect(input.getAttribute("aria-disabled")).toBe("true");
    expect(input.getAttribute("aria-readonly")).toBe("true");
    expect(input.getAttribute("aria-required")).toBe("true");
    expect(input.hasAttribute("data-disabled")).toBe(true);
    expect(input.hasAttribute("data-readonly")).toBe(true);
    expect(input.hasAttribute("data-required")).toBe(true);
  });

  it("composes user refs on Root, Input, and TextArea and clears them on unmount", () => {
    if (isSSR) return;

    const rootUserRef = createRef<HTMLDivElement>();
    const inputUserRef = createRef<HTMLInputElement>();
    const textAreaUserRef = createRef<HTMLTextAreaElement>();

    setup(() => {
      const f1 = createTextField();
      const f2 = createTextField();
      return $("div", {}, [
        f1.Root({ ref: rootUserRef }, [f1.Input({ ref: inputUserRef })]),
        f2.Root({}, [f2.TextArea({ ref: textAreaUserRef })]),
      ]);
    });

    expect(rootUserRef()).toBeInstanceOf(HTMLElement);
    expect(inputUserRef()).toBeInstanceOf(HTMLInputElement);
    expect(textAreaUserRef()).toBeInstanceOf(HTMLTextAreaElement);

    unmount();
    expect(rootUserRef()).toBeNull();
    expect(inputUserRef()).toBeNull();
    expect(textAreaUserRef()).toBeNull();
  });

  it("resets value on form reset even when readOnly is true", () => {
    if (isSSR) return;

    const readOnly = createValue(false);
    let formEl!: HTMLFormElement;

    const root = setup(() => {
      const form = $("form", {}, [
        TextField({
          defaultValue: "initial",
          readOnly,
          label: "ReadOnly Reset",
        }),
      ]);
      formEl = form;
      return form;
    });

    const input = root.querySelector("input") as HTMLInputElement;
    input.value = "changed";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    expect(input.value).toBe("changed");

    readOnly(true);
    formEl.reset();
    expect(input.value).toBe("initial");
  });

  it("keeps static controlled value unwrapped and exposes uncontrolled/writable as read-only derived", () => {
    let staticTf!: ReturnType<typeof createTextField>;
    let uncontrolledTf!: ReturnType<typeof createTextField>;
    let writableTf!: ReturnType<typeof createTextField>;
    const source = createValue("hello");

    setup(() => {
      staticTf = createTextField({ value: "hello" });
      uncontrolledTf = createTextField({ defaultValue: "init" });
      writableTf = createTextField({ value: source });
      return staticTf.Root({}, [staticTf.Input({})]);
    });

    expect(isValue(staticTf.value)).toBe(false);
    expect(staticTf.value).toBe("hello");

    expect(isValue(uncontrolledTf.value) && uncontrolledTf.value.isDerived).toBe(true);
    expect(isValue(writableTf.value) && writableTf.value.isDerived).toBe(true);
  });

  it("syncs dirty DOM input.value when setValue() is called programmatically after typing", () => {
    if (isSSR) return;

    let tf!: ReturnType<typeof createTextField>;
    const root = setup(() => {
      tf = createTextField({ id: "dirty-sync-tf", defaultValue: "Initial" });
      return tf.Root({}, [tf.Label({}, "Name"), tf.Input({})]);
    });

    const input = root.querySelector("[data-part='Input']") as HTMLInputElement;
    expect(input.value).toBe("Initial");

    // Simulate user typing which sets the DOM input's dirty value flag
    input.value = "Typed by user";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    expect(input.value).toBe("Typed by user");
    expect(tf.getValue()).toBe("Typed by user");

    // Programmatic update must overwrite the dirty DOM property
    tf.setValue("Reset programmatically!");
    expect(tf.getValue()).toBe("Reset programmatically!");
    expect(input.value).toBe("Reset programmatically!");
  });
});
