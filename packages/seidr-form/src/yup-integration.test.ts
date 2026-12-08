import { createComponent, mount } from "@fimbul-works/seidr";
import { $div } from "@fimbul-works/seidr/html";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as yup from "yup";
import { createField } from "./create-field.js";
import { createForm } from "./create-form.js";
import { handleSubmit } from "./handle-submit.js";
import { setValue } from "./methods/index.js";
import { validate } from "./validate/index.js";

describe("Yup Standard Schema integration", () => {
  let unmount: (() => void) | null = null;

  const setup = <T>(fn: () => T): T => {
    let result!: T;
    const App = createComponent(() => {
      result = fn();
      return $div();
    });
    unmount = mount(App, document.createElement("div"));
    return result;
  };

  afterEach(() => {
    unmount?.();
    unmount = null;
  });

  it("validates nested objects and arrays and routes issues by path", async () => {
    const schema = yup.object({
      profile: yup.object({
        name: yup.string().min(2, "Name must have at least 2 characters").required(),
        email: yup.string().email("Invalid email address").required(),
      }),
      tags: yup
        .array(
          yup.object({
            label: yup.string().required("Tag label is required"),
          }),
        )
        .required(),
    });

    const { form, profileName, profileEmail, tag0, tag1 } = setup(() => {
      const f = createForm({
        schema,
        initialValues: {
          profile: { name: "A", email: "not-an-email" },
          tags: [{ label: "ok" }, { label: "" }],
        },
      });
      return {
        form: f,
        profileName: createField(f, ["profile", "name"]),
        profileEmail: createField(f, ["profile", "email"]),
        tag0: createField(f, ["tags", 0, "label"]),
        tag1: createField(f, ["tags", 1, "label"]),
      };
    });

    const res = await validate(form);
    expect(res.issues?.length).toBeGreaterThan(0);

    expect(profileName.state().errors).toEqual(["Name must have at least 2 characters"]);
    expect(profileEmail.state().errors).toEqual(["Invalid email address"]);
    expect(tag0.state().errors).toEqual([]);
    expect(tag1.state().errors).toEqual(["Tag label is required"]);
  });

  it("handles cross-field yup.ref, root tests, and numeric coercion", async () => {
    const schema = yup
      .object({
        password: yup.string().min(6, "Password must be at least 6 chars").required(),
        confirm: yup
          .string()
          .oneOf([yup.ref("password")], "Passwords do not match")
          .required(),
        age: yup.number().integer().min(18, "Must be at least 18").required(),
      })
      .test("no-forbidden", "Password policy violation", (val) => val.password !== "forbidden");

    const onValid = vi.fn();
    const { form, confirm } = setup(() => {
      const f = createForm({
        schema,
        initialValues: {
          password: "secret",
          confirm: "mismatch",
          age: "25" as unknown as number,
        },
      });
      return { form: f, confirm: createField(f, ["confirm"]) };
    });

    await handleSubmit(form, onValid)();
    expect(confirm.state().errors).toEqual(["Passwords do not match"]);
    expect(form.state().errors).toContainEqual({ message: "Passwords do not match", path: ["confirm"] });
    expect(onValid).not.toHaveBeenCalled();

    setValue(form, ["password"], "forbidden");
    setValue(form, ["confirm"], "forbidden");
    await handleSubmit(form, onValid)();
    expect(form.state().errors).toEqual([{ message: "Password policy violation" }]);

    setValue(form, ["password"], "super-secret");
    setValue(form, ["confirm"], "super-secret");
    await handleSubmit(form, onValid)();
    expect(form.state().errors).toEqual([]);
    expect(onValid).toHaveBeenCalledWith({ password: "super-secret", confirm: "super-secret", age: 25 }, undefined);
  });

  it("handles async Yup .test validation, isValidating state, and revalidation", async () => {
    let resolveAsync!: (available: boolean) => void;
    const schema = yup.object({
      username: yup
        .string()
        .required()
        .test(
          "unique",
          "Username is already taken",
          () =>
            new Promise<boolean>((resolve) => {
              resolveAsync = resolve;
            }),
        ),
    });

    const { form, username } = setup(() => {
      const f = createForm({
        schema,
        initialValues: { username: "taken" },
      });
      return { form: f, username: createField(f, ["username"]) };
    });

    // Trigger submit and await promise cleanly while resolving async check
    const pendingSubmit = handleSubmit(form, () => {})();
    expect(form.state().isValidating).toBe(true);
    resolveAsync(false);
    await pendingSubmit;

    expect(form.state().isValidating).toBe(false);
    expect(username.state().errors).toEqual(["Username is already taken"]);

    setValue(form, ["username"], "available");
    expect(form.state().isValidating).toBe(true);
    resolveAsync(true);
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(form.state().isValidating).toBe(false);
    expect(username.state().errors).toEqual([]);
  });
});
