import { createComponent, mount, type SeidrChild } from "@fimbul-works/seidr";
import { $form } from "@fimbul-works/seidr/html";
import { describeDualMode } from "@fimbul-works/seidr/testing";
import { Checkbox, FormControl, NumberField, RadioGroup, Select, Switch, TextField } from "@fimbul-works/seidr-ui";
import { afterEach, expect, it, vi } from "vitest";
import { z } from "zod";
import { createForm } from "../create-form.js";
import type { FieldHandle, FormInstance } from "../types.js";
import { bindChecked, bindField, bindFormControl, bindNumberField } from "./index.js";

describeDualMode("@fimbul-works/seidr-form/ui adapters", ({ getDocument, isSSR }) => {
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
    type Values = {
      email: string;
      age: number;
      agree: boolean;
      alerts: boolean;
      plan: string;
      country: string;
      custom: string;
    };

    const onSubmit = vi.fn();
    const customFocusoutSpy = vi.fn();
    let form!: FormInstance<Values>;
    let emailField!: FieldHandle<string, Values>;
    let ageField!: FieldHandle<number, Values>;
    let agreeField!: FieldHandle<boolean, Values>;
    let alertsField!: FieldHandle<boolean, Values>;
    let planField!: FieldHandle<string, Values>;
    let countryField!: FieldHandle<string, Values>;
    let customField!: FieldHandle<string, Values>;

    const root = setup(() => {
      form = createForm({
        initialValues: {
          email: "",
          age: 20,
          agree: false,
          alerts: true,
          plan: "starter",
          country: "fi",
          custom: "",
        },
        schema: z.object({
          email: z.string().email("Invalid email"),
          age: z.number().min(18, "Adult required"),
          agree: z.boolean().refine((v) => v === true, { error: "Must accept terms" }),
          alerts: z.boolean(),
          plan: z.string().min(1),
          country: z.string().min(1),
          custom: z.string().min(1, "Custom required"),
        }),
        validateOn: "blur",
        onSubmit,
      });

      emailField = form.field("email");
      ageField = form.field("age");
      agreeField = form.field("agree");
      alertsField = form.field("alerts");
      planField = form.field("plan");
      countryField = form.field("country");
      customField = form.field("custom");

      return $form(form.formProps(), [
        TextField({
          label: "Email",
          ...bindField(emailField, {
            rootProps: { onfocusout: customFocusoutSpy },
          }),
        }),
        NumberField({
          label: "Age",
          ...bindNumberField(ageField),
        }),
        Checkbox({
          label: "Agree",
          ...bindChecked(agreeField),
        }),
        Switch({
          label: "Alerts",
          ...bindChecked(alertsField),
        }),
        RadioGroup({
          label: "Plan",
          items: [
            { value: "starter", label: "Starter" },
            { value: "pro", label: "Pro" },
          ],
          ...bindField(planField),
        }),
        Select({
          label: "Country",
          options: [
            { value: "fi", label: "Finland" },
            { value: "se", label: "Sweden" },
          ],
          ...bindField(countryField),
        }),
        FormControl({
          ...bindFormControl(customField),
          children: "Custom control",
        }),
      ]);
    });

    const textRoot = root.querySelector('[data-component="TextField"][data-part="Root"]') as HTMLElement;
    const textInput = textRoot.querySelector("input") as HTMLInputElement;
    const textLabel = textRoot.querySelector("label") as HTMLElement;
    const numRoot = root.querySelector('[data-component="NumberField"][data-part="Root"]') as HTMLElement;
    const numInput = numRoot.querySelector("input") as HTMLInputElement;
    const numIncrement = numRoot.querySelector('[data-part="IncrementTrigger"]') as HTMLButtonElement;
    const cbInput = root.querySelector('[data-component="Checkbox"]')?.querySelector("input") as HTMLInputElement;
    const swInput = root.querySelector('[data-component="Switch"]')?.querySelector("input") as HTMLInputElement;

    expect(textInput).not.toBeNull();
    expect(numInput.value || numInput.getAttribute("value")).toBe("20");
    expect(swInput.checked || swInput.hasAttribute("checked")).toBe(true);

    if (!isSSR) {
      // Composite focusout: focus moving inside TextField root MUST NOT trigger blur validation
      textRoot.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: textLabel }));
      expect(emailField.isTouched()).toBe(false);
      expect(emailField.error()).toBeUndefined();
      expect(customFocusoutSpy).toHaveBeenCalledTimes(1);

      // Composite focusout: focus leaving NumberField root to outside DOES trigger blur
      numInput.focus();
      numRoot.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: textInput }));
      expect(ageField.isTouched()).toBe(true);
      expect(ageField.validationState()).toBe("valid");

      // Internal focus movement between NumberField input and IncrementTrigger does NOT blur
      emailField.setTouched(false);
      numRoot.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: numIncrement }));

      // Blur TextField outside -> marks touched and validates invalid email
      textRoot.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: document.body }));
      expect(emailField.isTouched()).toBe(true);
      expect(emailField.error()).toBe("Invalid email");
      expect(textRoot.getAttribute("data-invalid")).toBe("");
      expect(textInput.getAttribute("aria-invalid")).toBe("true");

      // Typing into TextField updates form state and clears error (revalidateOn: "change")
      textInput.value = "ada@example.com";
      textInput.dispatchEvent(new Event("input", { bubbles: true }));
      expect(form.getValue("email")).toBe("ada@example.com");
      expect(emailField.error()).toBeUndefined();
      expect(emailField.validationState()).toBe("valid");
      expect(textRoot.getAttribute("data-valid")).toBe("");

      // Toggling Checkbox updates form state
      cbInput.click();
      expect(form.getValue("agree")).toBe(true);

      // Clicking Switch updates alerts
      swInput.click();
      expect(form.getValue("alerts")).toBe(false);

      // Submit fails due to missing custom -> error populated
      await form.submit();
      expect(customField.error()).toBe("Custom required");

      // Make age invalid and submit -> should focus NumberField's inner <input>
      ageField.setValue(10);
      customField.setValue("ok");
      await form.submit();
      expect(document.activeElement).toBe(numInput);

      // Fix age -> valid submit
      ageField.setValue(25);
      const submitted = await form.submit();
      expect(submitted).toEqual({
        email: "ada@example.com",
        age: 25,
        agree: true,
        alerts: false,
        plan: "starter",
        country: "fi",
        custom: "ok",
      });
      expect(onSubmit).toHaveBeenCalledTimes(1);
    }

    form.destroy();
  });

  it("respects showValidState=false on Seidr UI controls", async () => {
    let form!: FormInstance<{ username: string }>;
    let username!: FieldHandle<string, { username: string }>;

    const root = setup(() => {
      form = createForm({
        initialValues: { username: "ada" },
        showValidState: false,
      });
      username = form.field("username");
      return TextField({
        label: "Username",
        ...bindField(username),
      });
    });

    const textRoot = root.querySelector('[data-component="TextField"][data-part="Root"]') as HTMLElement;
    await form.validate();

    expect(username.isValid()).toBe(true);
    expect(username.validationState()).toBeUndefined();
    expect(textRoot.hasAttribute("data-valid")).toBe(false);
    expect(textRoot.hasAttribute("data-invalid")).toBe(false);

    form.destroy();
  });
});
