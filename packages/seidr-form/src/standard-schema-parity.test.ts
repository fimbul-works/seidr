import { createComponent, mount } from "@fimbul-works/seidr";
import { $button, $form, $input } from "@fimbul-works/seidr/html";
import { type as ark } from "arktype";
import * as v from "valibot";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as yup from "yup";
import { z } from "zod";
import { createField } from "./create-field.js";
import { createForm } from "./create-form.js";
import { formProps } from "./methods/index.js";
import type { StandardSchemaV1 } from "./standard-schema/index.js";
import type { FormInstance } from "./types.js";

interface SignupInput {
  email: string;
  age: string | number;
}

interface SignupOutput {
  email: string;
  age: number;
}

const makeZodSchema = (): StandardSchemaV1<SignupInput, SignupOutput> =>
  z.object({
    email: z.string().email("Invalid email"),
    age: z.coerce.number().min(18, "Minimum age is 18"),
  });

const makeValibotSchema = (): StandardSchemaV1<SignupInput, SignupOutput> =>
  v.object({
    email: v.pipe(v.string(), v.email("Invalid email")),
    age: v.pipe(v.unknown(), v.transform(Number), v.number(), v.minValue(18, "Minimum age is 18")),
  });

const makeArkTypeSchema = (): StandardSchemaV1<SignupInput, SignupOutput> =>
  ark({
    email: "string.email",
    age: ark("string.numeric.parse").to("number >= 18").or("number >= 18"),
  }) as unknown as StandardSchemaV1<SignupInput, SignupOutput>;

const makeYupSchema = (): StandardSchemaV1<SignupInput, SignupOutput> =>
  yup.object({
    email: yup.string().email("Invalid email").required(),
    age: yup.number().min(18, "Minimum age is 18").required(),
  }) as unknown as StandardSchemaV1<SignupInput, SignupOutput>;

describe.each([
  { library: "Zod", createSchema: makeZodSchema },
  { library: "Valibot", createSchema: makeValibotSchema },
  { library: "ArkType", createSchema: makeArkTypeSchema },
  { library: "Yup", createSchema: makeYupSchema },
])("Standard Schema v1 parity ($library)", ({ createSchema }) => {
  let root: HTMLElement | null = null;
  let unmount: (() => void) | null = null;

  afterEach(() => {
    unmount?.();
    unmount = null;
    root?.remove();
    root = null;
  });

  it("runs the exact same submit, error, focus, revalidation, and coercion lifecycle", async () => {
    root = document.createElement("div");
    document.body.appendChild(root);

    const onValid = vi.fn();
    let form!: FormInstance<SignupInput, SignupOutput>;

    const App = createComponent(() => {
      form = createForm({
        schema: createSchema(),
        initialValues: { email: "bad", age: "16" },
      });
      const email = createField(form, ["email"]);
      const age = createField(form, ["age"]);

      return $form(formProps(form, onValid), [
        $input({ id: "email", ...email.props }),
        $input({ id: "age", ...age.props }),
        $button({ type: "submit" }, "Submit"),
      ]);
    });

    unmount = mount(App, root);

    const formEl = root.querySelector("form") as HTMLFormElement;
    const emailInput = root.querySelector("#email") as HTMLInputElement;
    const ageInput = root.querySelector("#age") as HTMLInputElement;

    // 1. Invalid submission marks submitted, surfaces errors on both fields, and focuses first invalid field
    formEl.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(form.state().isSubmitted).toBe(true);
    expect(form.fields.get("email")?.state().errors.length).toBeGreaterThan(0);
    expect(form.fields.get("age")?.state().errors.length).toBeGreaterThan(0);
    expect(document.activeElement).toBe(emailInput);
    expect(onValid).not.toHaveBeenCalled();

    // 2. Typing valid values triggers live revalidation and clears errors
    emailInput.value = "ada@example.com";
    emailInput.dispatchEvent(new Event("input", { bubbles: true }));
    ageInput.value = "25";
    ageInput.dispatchEvent(new Event("input", { bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(form.fields.get("email")?.state().errors).toEqual([]);
    expect(form.fields.get("age")?.state().errors).toEqual([]);

    // 3. Valid submit passes coerced numeric `age: 25` to onValid
    formEl.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(onValid).toHaveBeenCalledTimes(1);
    expect(onValid).toHaveBeenCalledWith({ email: "ada@example.com", age: 25 }, expect.anything());
  });
});
