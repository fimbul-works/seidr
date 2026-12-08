import { createComponent, mount } from "@fimbul-works/seidr";
import { $input } from "@fimbul-works/seidr/html";
import { afterEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { createField } from "../create-field.js";
import { createForm } from "../create-form.js";
import { reset } from "./reset.js";
import { setErrors } from "./set-errors.js";
import { setFormErrors } from "./set-form-errors.js";
import { setValue } from "./set-value.js";

describe("reset", () => {
  let unmount: (() => void) | null = null;

  afterEach(() => {
    unmount?.();
    unmount = null;
  });

  it("restores initial values or nextInitialValues and clears touched, errors, and form flags", () => {
    const container = document.createElement("div");
    let form!: ReturnType<typeof createForm<{ name: string }>>;
    let nameField!: ReturnType<typeof createField<{ name: string }, { name: string }, ["name"]>>;
    let inputEl!: HTMLInputElement;

    const App = createComponent(() => {
      form = createForm({
        schema: z.object({ name: z.string() }),
        initialValues: { name: "Ada" },
      });
      nameField = createField(form, ["name"]);
      inputEl = $input({ ...nameField.props });
      return inputEl;
    });

    unmount = mount(App, container);

    setValue(form, ["name"], "Grace");
    setErrors(form, ["name"], ["Err"]);
    setFormErrors(form, ["Root"]);

    reset(form);
    expect(nameField.state()).toEqual({
      value: "Ada",
      initialValue: "Ada",
      isTouched: false,
      errors: [],
    });
    expect(inputEl.value).toBe("Ada");
    expect(form.state().errors).toEqual([]);

    reset(form, { name: "Margaret" });
    expect(nameField.state().value).toBe("Margaret");
    expect(nameField.state().initialValue).toBe("Margaret");
    expect(inputEl.value).toBe("Margaret");
  });
});
