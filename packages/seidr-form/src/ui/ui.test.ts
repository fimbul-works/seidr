import { createComponent, mount, type SeidrChild } from "@fimbul-works/seidr";
import { $form } from "@fimbul-works/seidr/html";
import { describeDualMode } from "@fimbul-works/seidr/testing";
import { Checkbox, FormControl, NumberField, RadioGroup, Select, Switch, TextField } from "@fimbul-works/seidr-ui";
import { afterEach, expect, it, vi } from "vitest";
import { z } from "zod";
import { createField } from "../create-field.js";
import { createForm } from "../create-form.js";
import { formProps, getValue, setValue } from "../methods/index.js";
import type { FieldHandle, FormInstance } from "../types.js";
import { validate } from "../validate/index.js";
import { bindFormControl } from "./index.js";

describeDualMode("@fimbul-works/seidr-form/ui bindFormControl", ({ getDocument, isSSR }) => {
  let target: HTMLElement | null = null;
  let unmount: (() => void) | null = null;

  afterEach(() => {
    unmount?.();
    unmount = null;
    target?.remove();
    target = null;
  });

  const setup = (factory: () => SeidrChild) => {
    const doc = getDocument();
    target = doc.createElement("div");
    doc.body.appendChild(target);
    const App = createComponent(factory);
    unmount = mount(App, target);
    return target;
  };

  it("integrates with TextField, NumberField, Checkbox, Switch, RadioGroup, Select, and FormControl", async () => {
    const schema = z.object({
      email: z.string().email("Invalid email"),
      age: z.number().min(18, "Adult required"),
      agree: z.literal(true, { error: "Must accept terms" }),
      alerts: z.boolean(),
      plan: z.string().min(1),
      country: z.string().min(1),
      custom: z.string().min(1, "Custom required"),
    });
    type Values = z.infer<typeof schema>;

    const onValid = vi.fn();
    const customFocusoutSpy = vi.fn();
    let form!: FormInstance<Values>;
    let emailField!: FieldHandle<string>;
    let ageField!: FieldHandle<number>;
    let agreeField!: FieldHandle<boolean>;
    let alertsField!: FieldHandle<boolean>;
    let planField!: FieldHandle<string>;
    let countryField!: FieldHandle<string>;
    let customField!: FieldHandle<string>;

    const root = setup(() => {
      form = createForm({
        schema,
        initialValues: {
          email: "",
          age: 20,
          agree: false,
          alerts: true,
          plan: "starter",
          country: "fi",
          custom: "",
        },
        validateOn: "blur",
      });

      emailField = createField(form, ["email"]);
      ageField = createField(form, ["age"]);
      agreeField = createField(form, ["agree"]);
      alertsField = createField(form, ["alerts"]);
      planField = createField(form, ["plan"]);
      countryField = createField(form, ["country"]);
      customField = createField(form, ["custom"]);

      return $form(formProps(form, onValid), [
        TextField({
          label: "Email",
          ...bindFormControl(emailField, {
            rootProps: { onfocusout: customFocusoutSpy },
          }),
        }),
        NumberField({
          label: "Age",
          ...bindFormControl(ageField, { mode: "number" }),
        }),
        Checkbox({
          label: "Agree",
          ...bindFormControl(agreeField, { mode: "checked" }),
        }),
        Switch({
          label: "Alerts",
          ...bindFormControl(alertsField, { mode: "checked" }),
        }),
        RadioGroup({
          label: "Plan",
          items: [
            { value: "starter", label: "Starter" },
            { value: "pro", label: "Pro" },
          ],
          ...bindFormControl(planField),
        }),
        Select({
          label: "Country",
          options: [
            { value: "fi", label: "Finland" },
            { value: "se", label: "Sweden" },
          ],
          ...bindFormControl(countryField),
        }),
        FormControl({
          ...bindFormControl(customField, { mode: "control" }),
          children: "Custom control",
        }),
      ]);
    });

    const textRoot = root.querySelector('[data-component="TextField"][data-part="Root"]') as HTMLElement;
    const textInput = textRoot.querySelector("input") as HTMLInputElement;
    const textLabel = textRoot.querySelector("label") as HTMLElement;
    const numRoot = root.querySelector('[data-component="NumberField"][data-part="Root"]') as HTMLElement;
    const numInput = numRoot.querySelector("input") as HTMLInputElement;
    const cbInput = root.querySelector('[data-component="Checkbox"]')?.querySelector("input") as HTMLInputElement;
    const swInput = root.querySelector('[data-component="Switch"]')?.querySelector("input") as HTMLInputElement;

    expect(textInput).not.toBeNull();
    expect(numInput.value || numInput.getAttribute("value")).toBe("20");
    expect(swInput.checked || swInput.hasAttribute("checked")).toBe(true);

    if (!isSSR) {
      // Composite focusout: focus moving inside TextField root MUST NOT trigger blur validation
      textRoot.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: textLabel }));
      expect(emailField.state().isTouched).toBe(false);
      expect(emailField.state().errors).toEqual([]);
      expect(customFocusoutSpy).toHaveBeenCalledTimes(1);

      // Composite focusout: leaving NumberField root DOES trigger blur & sets valid
      numInput.focus();
      numRoot.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: textInput }));
      expect(ageField.state().isTouched).toBe(true);
      expect(numRoot.getAttribute("data-valid")).toBe("");

      // Blur TextField outside -> marks touched and validates invalid email
      textRoot.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: document.body }));
      expect(emailField.state().isTouched).toBe(true);
      expect(emailField.state().errors).toEqual(["Invalid email"]);
      expect(textRoot.getAttribute("data-invalid")).toBe("");
      expect(textInput.getAttribute("aria-invalid")).toBe("true");

      // Typing into TextField updates form state and clears error
      textInput.value = "ada@example.com";
      textInput.dispatchEvent(new Event("input", { bubbles: true }));
      expect(getValue(form, ["email"])).toBe("ada@example.com");
      expect(emailField.state().errors).toEqual([]);
      expect(textRoot.getAttribute("data-valid")).toBe("");

      // Toggle Checkbox & Switch
      cbInput.click();
      expect(getValue(form, ["agree"])).toBe(true);
      swInput.click();
      expect(getValue(form, ["alerts"])).toBe(false);

      // Submit fails with custom error
      const formEl = root.querySelector("form") as HTMLFormElement;
      formEl.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      await Promise.resolve();
      expect(customField.state().errors).toEqual(["Custom required"]);

      // Make age invalid and submit -> should focus NumberField's inner <input>
      setValue(form, ["age"], 10);
      setValue(form, ["custom"], "ok");
      formEl.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      await Promise.resolve();
      expect(document.activeElement).toBe(numInput);

      // Fix age -> valid submit
      setValue(form, ["age"], 25);
      formEl.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      await Promise.resolve();
      await Promise.resolve();
      expect(onValid).toHaveBeenCalledWith(
        {
          email: "ada@example.com",
          age: 25,
          agree: true,
          alerts: false,
          plan: "starter",
          country: "fi",
          custom: "ok",
        },
        expect.anything(),
      );
    }
  });

  it("respects showValidState=false on Seidr UI controls", async () => {
    let form!: FormInstance<{ username: string }>;
    let username!: FieldHandle<string>;

    const root = setup(() => {
      form = createForm({
        schema: z.object({ username: z.string().min(1) }),
        initialValues: { username: "ada" },
      });
      username = createField(form, ["username"]);
      return TextField({
        label: "Username",
        ...bindFormControl(username, { showValidState: false }),
      });
    });

    const textRoot = root.querySelector('[data-component="TextField"][data-part="Root"]') as HTMLElement;
    await validate(form);

    expect(username.state().errors).toEqual([]);
    expect(textRoot.hasAttribute("data-valid")).toBe(false);
    expect(textRoot.hasAttribute("data-invalid")).toBe(false);
  });
});
