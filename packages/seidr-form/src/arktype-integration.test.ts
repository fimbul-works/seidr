import { createComponent, mount } from "@fimbul-works/seidr";
import { $div } from "@fimbul-works/seidr/html";
import { type } from "arktype";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createField } from "./create-field.js";
import { createForm } from "./create-form.js";
import { handleSubmit } from "./handle-submit.js";
import { setValue } from "./methods/index.js";
import { validate } from "./validate/index.js";

describe("ArkType Standard Schema integration", () => {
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
    const schema = type({
      profile: {
        name: "string >= 2",
        email: "string.email",
      },
      tags: type({
        label: "string >= 1",
      }).array(),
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
    expect(res.issues?.length).toBe(3);

    expect(profileName.state().errors.length).toBeGreaterThan(0);
    expect(profileEmail.state().errors.length).toBeGreaterThan(0);
    expect(tag0.state().errors).toEqual([]);
    expect(tag1.state().errors.length).toBeGreaterThan(0);
  });

  it("handles cross-field narrow(), root errors, coercion, and revalidation on setValue", async () => {
    const schema = type({
      password: "string >= 6",
      confirm: "string",
      age: type("string.numeric.parse").to("number >= 18").or("number >= 18"),
    })
      .narrow((data, ctx) =>
        data.password === data.confirm
          ? true
          : ctx.reject({
              message: "Passwords do not match",
              path: ["confirm"],
            }),
      )
      .narrow((data, ctx) =>
        data.password !== "forbidden" ? true : ctx.reject({ message: "Password policy violation" }),
      );

    const onValid = vi.fn();
    const { form, confirm } = setup(() => {
      const f = createForm({
        schema,
        initialValues: {
          password: "secret",
          confirm: "mismatch",
          age: "25",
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
    expect(confirm.state().errors).toEqual([]);

    await handleSubmit(form, onValid)();
    expect(form.state().errors).toEqual([{ message: "Password policy violation" }]);

    setValue(form, ["password"], "super-secret");
    setValue(form, ["confirm"], "super-secret");
    await handleSubmit(form, onValid)();
    expect(form.state().errors).toEqual([]);
    expect(onValid).toHaveBeenCalledWith({ password: "super-secret", confirm: "super-secret", age: 25 }, undefined);
  });
});
