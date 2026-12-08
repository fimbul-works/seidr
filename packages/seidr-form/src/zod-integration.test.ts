import { createComponent, mount } from "@fimbul-works/seidr";
import { $div } from "@fimbul-works/seidr/html";
import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { createField } from "./create-field.js";
import { createForm } from "./create-form.js";
import { handleSubmit } from "./handle-submit.js";
import { setValue } from "./methods/index.js";
import { extractFieldSchema } from "./standard-schema/index.js";
import { validate } from "./validate/index.js";

describe("Zod v4 Standard Schema integration", () => {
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

  it("extracts sub-schemas with extractFieldSchema and handles async Zod refinements", async () => {
    const schema = z.object({
      username: z
        .string()
        .min(3)
        .refine(async (val) => val !== "taken", { message: "Username is already taken" }),
      nickname: z.string().min(2, "Nickname too short"),
    });

    const { username, nickname } = setup(() => {
      const f = createForm({
        schema,
        initialValues: { username: "taken", nickname: "A" },
      });
      return {
        username: createField(f, ["username"], {
          schema: extractFieldSchema(schema, ["username"]),
          validateOn: "blur",
          revalidateOn: "input",
        }),
        nickname: createField(f, ["nickname"]),
      };
    });

    username.props.onblur(new FocusEvent("blur"));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(username.state().errors).toEqual(["Username is already taken"]);
    expect(nickname.state().errors).toEqual([]);
  });
});
