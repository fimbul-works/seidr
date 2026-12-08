import { createComponent, mount } from "@fimbul-works/seidr";
import { $div } from "@fimbul-works/seidr/html";
import * as v from "valibot";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createField } from "./create-field.js";
import { createForm } from "./create-form.js";
import { handleSubmit } from "./handle-submit.js";
import { setValue } from "./methods/index.js";
import { extractFieldSchema } from "./standard-schema/index.js";
import { validate } from "./validate/index.js";

describe("Valibot Standard Schema integration", () => {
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
    const schema = v.object({
      profile: v.object({
        name: v.pipe(v.string(), v.minLength(2, "Name must have at least 2 characters")),
        email: v.pipe(v.string(), v.email("Invalid email address")),
      }),
      tags: v.array(
        v.object({
          label: v.pipe(v.string(), v.minLength(1, "Tag label is required")),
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

  it("handles forward cross-field checks, root checks, and numeric coercion", async () => {
    const schema = v.pipe(
      v.object({
        password: v.pipe(v.string(), v.minLength(6, "Password must be at least 6 chars")),
        confirm: v.string(),
        age: v.pipe(
          v.unknown(),
          v.transform(Number),
          v.number("Must be a number"),
          v.minValue(18, "Must be at least 18"),
        ),
      }),
      v.forward(
        v.partialCheck(
          [["password"], ["confirm"]],
          (input) => input.password === input.confirm,
          "Passwords do not match",
        ),
        ["confirm"],
      ),
      v.check((input) => input.password !== "forbidden", "Password policy violation"),
    );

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

  it("extracts real Valibot field schemas with extractFieldSchema and validates async objectAsync", async () => {
    const extractableSchema = v.object({
      user: v.object({
        email: v.pipe(v.string(), v.email("Invalid email")),
        nickname: v.optional(v.pipe(v.string(), v.minLength(2, "Nickname too short"))),
      }),
      tags: v.array(v.object({ label: v.pipe(v.string(), v.minLength(1, "Label required")) })),
    });

    const userEmailSchema = extractFieldSchema(extractableSchema, ["user", "email"]);
    const tagLabelSchema = extractFieldSchema(extractableSchema, ["tags", 0, "label"]);
    const nicknameSchema = extractFieldSchema(extractableSchema, ["user", "nickname"]);

    expect(userEmailSchema).toBeDefined();
    expect(tagLabelSchema).toBeDefined();
    expect(nicknameSchema).toBeDefined();
    expect((await nicknameSchema!["~standard"].validate(undefined)).issues).toBeUndefined();
    expect((await tagLabelSchema!["~standard"].validate("")).issues?.[0]?.message).toBe("Label required");

    let resolveCheck: ((ok: boolean) => void) | undefined;
    const asyncSchema = v.objectAsync({
      username: v.pipeAsync(
        v.string(),
        v.minLength(3),
        v.checkAsync(
          () =>
            new Promise<boolean>((resolve) => {
              resolveCheck = resolve;
            }),
          "Username is already taken",
        ),
      ),
      nickname: v.pipe(v.string(), v.minLength(2, "Nickname too short")),
    });

    const usernameSubSchema = extractFieldSchema(asyncSchema, ["username"]);
    expect(usernameSubSchema).toBeDefined();

    const { form, username, nickname } = setup(() => {
      const f = createForm({
        schema: asyncSchema,
        initialValues: { username: "taken", nickname: "A" },
      });
      return {
        form: f,
        username: createField(f, ["username"], {
          schema: usernameSubSchema,
          validateOn: "blur",
          revalidateOn: "input",
        }),
        nickname: createField(f, ["nickname"]),
      };
    });

    username.props.onblur(new FocusEvent("blur"));
    expect(form.state().isValidating).toBe(true);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(resolveCheck).toBeTypeOf("function");
    resolveCheck?.(false);
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(form.state().isValidating).toBe(false);
    expect(username.state().errors).toEqual(["Username is already taken"]);
    expect(nickname.state().errors).toEqual([]);

    resolveCheck = undefined;
    setValue(form, ["username"], "available");
    expect(form.state().isValidating).toBe(true);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(resolveCheck).toBeTypeOf("function");
    resolveCheck?.(true);
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(form.state().isValidating).toBe(false);
    expect(username.state().errors).toEqual([]);
  });
});
