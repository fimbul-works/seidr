import { createComponent, createValue, isValue, mount } from "@fimbul-works/seidr";
import { $input } from "@fimbul-works/seidr/html";
import { describeDualMode } from "@fimbul-works/seidr/testing";
import { afterEach, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { createFormControl, FormControl, type ValidationState } from "./index.js";

const LABEL_TEXT = "Email Address";
const DESC_TEXT = "We will never share your email address.";
const ERROR_TEXT = "Please enter a valid email address.";

describeDualMode("FormControl", ({ getDocument, isSSR }) => {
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

  it("should render a basic form control with proper ARIA wiring", () => {
    const root = setup(() =>
      FormControl({
        id: "test-email",
        name: "email",
        label: LABEL_TEXT,
        field: $input({ type: "email", id: "test-email-field" }),
        description: DESC_TEXT,
        errorMessage: ERROR_TEXT,
      }),
    );

    const label = root.querySelector("label")!;
    const input = root.querySelector("input")!;
    const desc = Array.from(root.querySelectorAll("div")).find((el) => el.textContent === DESC_TEXT);

    expect(label).not.toBeNull();
    expect(input).not.toBeNull();
    expect(desc).toBeDefined();

    expect(root.querySelector("#test-email")?.getAttribute("data-component")).toBe("FormControl");
    expect(root.querySelector("#test-email")?.getAttribute("data-part")).toBe("Root");
    expect(label.getAttribute("data-component")).toBe("FormControl");
    expect(label.getAttribute("data-part")).toBe("Label");
    expect(desc?.getAttribute("data-component")).toBe("FormControl");
    expect(desc?.getAttribute("data-part")).toBe("Description");

    expect(label.getAttribute("for")).toBe(input.id);
    expect(label.id).toBe("test-email-label");
    expect(desc?.id).toBe("test-email-description");

    // By default, not invalid, so error message is not rendered
    const errorEl = Array.from(root.querySelectorAll("div")).find((el) => el.textContent === ERROR_TEXT);
    expect(errorEl).toBeUndefined();
  });

  it("should support pre-bound compound instance pattern createFormControl", () => {
    const root = setup(() => {
      const form = createFormControl({
        id: "prebound-form",
        name: "prebound-name",
        required: true,
      });

      return form.Root({}, [
        form.Label({}, LABEL_TEXT),
        $input({ type: "text", ...form.fieldProps }),
        form.Description({}, DESC_TEXT),
      ]);
    });

    const label = root.querySelector("label")!;
    const input = root.querySelector("input")!;
    const desc = Array.from(root.querySelectorAll("div")).find((el) => el.textContent === DESC_TEXT);

    expect(label.getAttribute("for")).toBe(input.id);
    expect(input.getAttribute("name")).toBe("prebound-name");
    expect(input.hasAttribute("required")).toBe(true);
    expect(input.getAttribute("aria-required")).toBe("true");
    expect(input.hasAttribute("data-required")).toBe(true);

    expect(input.getAttribute("aria-labelledby")).toBe(label.id);
    expect(input.getAttribute("aria-describedby")).toBe(desc?.id);
  });

  it("should wire error message and aria-describedby when invalid", () => {
    const root = setup(() =>
      FormControl({
        id: "invalid-field",
        name: "test",
        validationState: createValue<ValidationState | undefined>("invalid"),
        label: LABEL_TEXT,
        field: $input({ type: "text", id: "invalid-field-input" }),
        description: DESC_TEXT,
        errorMessage: ERROR_TEXT,
      }),
    );

    const rootEl = root.querySelector("#invalid-field")!;
    const label = root.querySelector("label")!;
    const errorEl = Array.from(root.querySelectorAll("div")).find((el) => el.textContent === ERROR_TEXT);

    expect(rootEl.hasAttribute("data-invalid")).toBe(true);
    expect(label.hasAttribute("data-invalid")).toBe(true);
    expect(errorEl).toBeDefined();
    expect(errorEl?.hasAttribute("data-invalid")).toBe(true);
    expect(errorEl?.id).toBe("invalid-field-error-message");
  });

  it("should support forceMount keeping error message in DOM with hidden attribute when valid", () => {
    const root = setup(() => {
      const form = createFormControl({
        id: "force-mount-form",
        validationState: createValue<ValidationState | undefined>("valid"),
      });

      return form.Root({}, [
        form.Label({}, LABEL_TEXT),
        $input({ ...form.fieldProps }),
        form.ErrorMessage({ forceMount: createValue(true) }, ERROR_TEXT),
      ]);
    });

    const errorEl = Array.from(root.querySelectorAll("div")).find((el) => el.textContent === ERROR_TEXT);
    expect(errorEl).toBeDefined();
    expect(errorEl?.hasAttribute("hidden")).toBe(true);
    expect(errorEl?.hasAttribute("data-valid")).toBe(true);
  });

  it("should not set htmlFor on Label when as is not label", () => {
    const root = setup(() => {
      const form = createFormControl({ id: "custom-label-form" });
      return form.Root({}, [form.Label({ as: "span" }, LABEL_TEXT), $input(form.fieldProps)]);
    });

    const spanLabel = root.querySelector("span")!;
    expect(spanLabel).not.toBeNull();
    expect(spanLabel.textContent).toBe(LABEL_TEXT);
    expect(spanLabel.hasAttribute("for")).toBe(false);
  });

  it("should allow FormControl() with default empty props", () => {
    const root = setup(() => FormControl());
    const rootEl = root.querySelector("[data-component='FormControl'][data-part='Root']");
    expect(rootEl).not.toBeNull();
  });

  it("should respect user-supplied id override on FormControlRoot", () => {
    const root = setup(() => {
      const form = createFormControl({ id: "base-form" });
      return form.Root({ id: "custom-root-id" }, [form.Label({}, LABEL_TEXT), $input(form.fieldProps)]);
    });

    expect(root.querySelector("#custom-root-id")).not.toBeNull();
    expect(root.querySelector("#base-form")).toBeNull();
    expect(root.querySelector("label")?.id).toBe("base-form-label");
  });

  it("should support static forceMount: true on ErrorMessage without registering errorMessageId while valid", () => {
    let capturedForm: ReturnType<typeof createFormControl> | undefined;
    const root = setup(() => {
      const form = createFormControl({
        id: "static-force-mount",
        validationState: "valid",
      });
      capturedForm = form;

      return form.Root({}, [
        form.Label({}, LABEL_TEXT),
        $input({ ...form.fieldProps }),
        form.ErrorMessage({ forceMount: true }, ERROR_TEXT),
      ]);
    });

    const errorEl = Array.from(root.querySelectorAll("div")).find((el) => el.textContent === ERROR_TEXT);
    expect(errorEl).toBeDefined();
    expect(errorEl?.hasAttribute("hidden")).toBe(true);
    expect(capturedForm?.errorMessageId()).toBeUndefined();
    expect(root.querySelector("input")?.hasAttribute("aria-describedby")).toBe(false);
  });

  it("should allow dataComponent override on compound subcomponents", () => {
    const root = setup(() => {
      const form = createFormControl({
        id: "custom-comp",
        validationState: "invalid",
      });

      return form.Root({ dataComponent: "CustomControl" }, [
        form.Label({ dataComponent: "CustomControl" }, LABEL_TEXT),
        $input(form.fieldProps),
        form.Description({ dataComponent: "CustomControl" }, DESC_TEXT),
        form.ErrorMessage({ dataComponent: "CustomControl" }, ERROR_TEXT),
      ]);
    });

    const parts = root.querySelectorAll("[data-component='CustomControl']");
    expect(parts.length).toBe(4);
  });

  if (!isSSR) {
    it("should ignore circular registerField(form.fieldId) and preserve reactive id updates", () => {
      const baseId = createValue("initial-id");
      let capturedForm: ReturnType<typeof createFormControl> | undefined;

      const root = setup(() => {
        const form = createFormControl({ id: baseId });
        capturedForm = form;
        form.registerField(form.fieldId);

        return form.Root({}, [form.Label({}, LABEL_TEXT), $input(form.fieldProps)]);
      });

      const input = root.querySelector("input")!;
      expect(capturedForm?.fieldId()).toBe("initial-id-field");
      expect(input.id).toBe("initial-id-field");

      baseId("updated-id");
      expect(capturedForm?.fieldId()).toBe("updated-id-field");
      expect(input.id).toBe("updated-id-field");
    });

    it("should scope errorMessageId registration to invalid visibility even with forceMount", () => {
      const validationState = createValue<ValidationState | undefined>(undefined);
      let capturedForm: ReturnType<typeof createFormControl> | undefined;

      const root = setup(() => {
        const form = createFormControl({
          id: "scoped-error-id",
          validationState,
        });
        capturedForm = form;

        return form.Root({}, [
          form.Label({}, LABEL_TEXT),
          $input(form.fieldProps),
          form.ErrorMessage({ forceMount: true }, ERROR_TEXT),
        ]);
      });

      const errorEl = Array.from(root.querySelectorAll("div")).find((el) => el.textContent === ERROR_TEXT)!;
      expect(errorEl).toBeDefined();
      expect(errorEl.hasAttribute("hidden")).toBe(true);
      expect(capturedForm?.errorMessageId()).toBeUndefined();

      validationState("invalid");
      expect(errorEl.hasAttribute("hidden")).toBe(false);
      expect(capturedForm?.errorMessageId()).toBe("scoped-error-id-error-message");

      validationState("valid");
      expect(errorEl.hasAttribute("hidden")).toBe(true);
      expect(capturedForm?.errorMessageId()).toBeUndefined();
    });

    it("should reactively update ARIA attributes and error visibility on validationState change", () => {
      const validationState = createValue<ValidationState | undefined>(undefined);
      const root = setup(() => {
        const form = createFormControl({
          id: "reactive-form",
          validationState,
        });

        return form.Root({}, [
          form.Label({}, LABEL_TEXT),
          $input(form.fieldProps),
          form.Description({}, DESC_TEXT),
          form.ErrorMessage({}, ERROR_TEXT),
        ]);
      });

      const input = root.querySelector("input")!;
      const desc = Array.from(root.querySelectorAll("div")).find((el) => el.textContent === DESC_TEXT)!;

      // Initially valid/undefined: only description in aria-describedby
      expect(input.getAttribute("aria-describedby")).toBe(desc.id);
      expect(input.hasAttribute("aria-invalid")).toBe(false);
      expect(root.textContent).not.toContain(ERROR_TEXT);

      // Mutate to invalid
      validationState("invalid");
      expect(input.getAttribute("aria-invalid")).toBe("true");
      expect(root.textContent).toContain(ERROR_TEXT);

      const errorEl = Array.from(root.querySelectorAll("div")).find((el) => el.textContent === ERROR_TEXT)!;
      expect(input.getAttribute("aria-describedby")).toBe(`${desc.id} ${errorEl.id}`);

      // Mutate back to valid
      validationState("valid");
      expect(input.hasAttribute("aria-invalid")).toBe(false);
      expect(input.getAttribute("aria-describedby")).toBe(desc.id);
      expect(root.textContent).not.toContain(ERROR_TEXT);
      expect(input.hasAttribute("data-valid")).toBe(true);
    });

    it("should pass axe accessibility checks", async () => {
      const root = setup(() => {
        const form = createFormControl({
          id: "accessible-email-field",
          required: true,
        });

        return form.Root({}, [
          form.Label({}, LABEL_TEXT),
          $input({ type: "email", ...form.fieldProps }),
          form.Description({}, DESC_TEXT),
          form.ErrorMessage({}, ERROR_TEXT),
        ]);
      });

      // @ts-expect-error vitest-axe types
      expect(await axe(root)).toHaveNoViolations();
    });
  }

  it("should handle static and omitted id, name, and fieldId without throwing and keep static values unwrapped", () => {
    let form!: ReturnType<typeof createFormControl>;

    const root = setup(() => {
      form = createFormControl({
        name: "static-name",
        fieldId: "static-field",
      });

      return form.Root({}, [form.Label({}, LABEL_TEXT), $input({ type: "text", ...form.fieldProps })]);
    });

    const input = root.querySelector("input")!;
    const label = root.querySelector("label")!;

    expect(isValue(form.id)).toBe(false);
    expect(isValue(form.name)).toBe(false);
    expect(form.name).toBe("static-name");
    expect(form.fieldId()).toBe("static-field");
    expect(input.getAttribute("name")).toBe("static-name");
    expect(input.id).toBe("static-field");
    expect(label.getAttribute("for")).toBe("static-field");
  });

  it("should keep static validationState, required, disabled, and readOnly unwrapped", () => {
    let form!: ReturnType<typeof createFormControl>;

    setup(() => {
      form = createFormControl({
        id: "static-flags",
        validationState: "invalid",
        required: true,
        disabled: true,
        readOnly: false,
      });

      return form.Root({}, [form.Label({}, LABEL_TEXT), $input({ type: "text", ...form.fieldProps })]);
    });

    expect(isValue(form.validationState)).toBe(false);
    expect(form.validationState).toBe("invalid");
    expect(isValue(form.isInvalid)).toBe(false);
    expect(form.isInvalid).toBe(true);
    expect(isValue(form.isValid)).toBe(false);
    expect(form.isValid).toBe(false);
    expect(isValue(form.isRequired)).toBe(false);
    expect(form.isRequired).toBe(true);
    expect(isValue(form.isDisabled)).toBe(false);
    expect(form.isDisabled).toBe(true);
    expect(isValue(form.isReadOnly)).toBe(false);
    expect(form.isReadOnly).toBe(false);
  });

  it("should support reactive Value<string> for id, name, and fieldId", () => {
    let idVal!: ReturnType<typeof createValue<string>>;
    let nameVal!: ReturnType<typeof createValue<string | undefined>>;
    let fieldIdVal!: ReturnType<typeof createValue<string>>;
    let form!: ReturnType<typeof createFormControl>;

    const root = setup(() => {
      idVal = createValue("dyn-id");
      nameVal = createValue<string | undefined>("dyn-name");
      fieldIdVal = createValue("dyn-field");

      form = createFormControl({
        id: idVal,
        name: nameVal,
        fieldId: fieldIdVal,
      });

      return form.Root({}, [form.Label({}, LABEL_TEXT), $input({ type: "text", ...form.fieldProps })]);
    });

    const rootEl = root.querySelector("[data-part='Root']")!;
    const label = root.querySelector("label")!;
    const input = root.querySelector("input")!;

    expect(isValue(form.id)).toBe(true);
    expect(isValue(form.name)).toBe(true);
    expect(isValue(form.id) && form.id.isDerived).toBe(true);
    expect(isValue(form.name) && form.name.isDerived).toBe(true);

    expect(rootEl.id).toBe("dyn-id");
    expect(input.getAttribute("name")).toBe("dyn-name");
    expect(input.id).toBe("dyn-field");
    expect(label.getAttribute("for")).toBe("dyn-field");

    if (!isSSR) {
      idVal("next-id");
      nameVal("next-name");
      fieldIdVal("next-field");

      expect(rootEl.id).toBe("next-id");
      expect(input.getAttribute("name")).toBe("next-name");
      expect(input.id).toBe("next-field");
      expect(label.getAttribute("for")).toBe("next-field");
    }
  });
});
