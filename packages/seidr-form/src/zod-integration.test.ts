import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { createField } from "./create-field.js";
import { createForm } from "./create-form.js";
import { handleSubmit } from "./handle-submit.js";
import { setValue } from "./methods.js";
import { extractFieldSchema } from "./standard-schema.js";
import { validate } from "./validate.js";

describe("Zod v4 Standard Schema integration", () => {
  it("validates nested objects and arrays and populates field states", async () => {
    const schema = z.object({
      profile: z.object({
        name: z.string().min(2, "Name must have at least 2 characters"),
        email: z.string().email("Invalid email address"),
      }),
      tags: z.array(
        z.object({
          label: z.string().min(1, "Tag label is required"),
        }),
      ),
    });

    const form = createForm({
      schema,
      initialValues: {
        profile: { name: "A", email: "not-an-email" },
        tags: [{ label: "ok" }, { label: "" }],
      },
    });

    const profileName = createField(form, ["profile", "name"]);
    const profileEmail = createField(form, ["profile", "email"]);
    const tag0 = createField(form, ["tags", 0, "label"]);
    const tag1 = createField(form, ["tags", 1, "label"]);

    const res = await validate(form);
    expect(res.issues?.length).toBeGreaterThan(0);

    expect(profileName.state().errors).toEqual(["Name must have at least 2 characters"]);
    expect(profileEmail.state().errors).toEqual(["Invalid email address"]);
    expect(tag0.state().errors).toEqual([]);
    expect(tag1.state().errors).toEqual(["Tag label is required"]);
  });

  it("handles Zod refinements, root errors, and z.coerce output", async () => {
    const schema = z
      .object({
        password: z.string().min(6, "Password must be at least 6 chars"),
        confirm: z.string(),
        age: z.coerce.number().int().min(18, "Must be at least 18"),
      })
      .refine((data) => data.password === data.confirm, {
        message: "Passwords do not match",
        path: ["confirm"],
      })
      .refine((data) => data.password !== "forbidden", {
        message: "Password policy violation",
      });

    const onValid = vi.fn();
    const form = createForm({
      schema,
      initialValues: {
        password: "secret",
        confirm: "mismatch",
        age: "25" as unknown as number,
      },
    });
    const confirm = createField(form, ["confirm"]);

    await handleSubmit(form, onValid)();
    expect(confirm.state().errors).toEqual(["Passwords do not match"]);
    expect(onValid).not.toHaveBeenCalled();

    setValue(form, ["password"], "forbidden");
    setValue(form, ["confirm"], "forbidden");
    await handleSubmit(form, onValid)();
    expect(form.state().errors).toEqual(["Password policy violation"]);

    setValue(form, ["password"], "super-secret");
    setValue(form, ["confirm"], "super-secret");
    await handleSubmit(form, onValid)();
    expect(onValid).toHaveBeenCalledWith({ password: "super-secret", confirm: "super-secret", age: 25 }, undefined);
  });

  it("extracts sub-schemas with extractFieldSchema and handles async Zod refinements", async () => {
    const schema = z.object({
      username: z
        .string()
        .min(3)
        .refine(async (val) => val !== "taken", { message: "Username is already taken" }),
      nickname: z.string().min(2, "Nickname too short"),
    });

    const form = createForm({
      schema,
      initialValues: { username: "taken", nickname: "A" },
    });

    const username = createField(form, ["username"], {
      schema: extractFieldSchema(schema, ["username"]),
      validateOn: "blur",
      revalidateOn: "input",
    });
    const nickname = createField(form, ["nickname"]);

    username.props.onblur(new FocusEvent("blur"));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(username.state().errors).toEqual(["Username is already taken"]);
    expect(nickname.state().errors).toEqual([]);

    setValue(form, ["username"], "available");
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(username.state().errors).toEqual([]);
  });
});
