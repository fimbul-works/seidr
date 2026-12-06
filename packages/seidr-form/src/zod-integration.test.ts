import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { createForm } from "./create-form.js";

describe("Zod v4 Standard Schema integration", () => {
  it("validates nested objects and arrays and routes issues by path", async () => {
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
      initialValues: {
        profile: { name: "A", email: "not-an-email" },
        tags: [{ label: "ok" }, { label: "" }],
      },
      schema,
    });

    const valid = await form.validate();
    expect(valid).toBe(false);
    expect(form.errors()).toEqual({
      "profile.name": ["Name must have at least 2 characters"],
      "profile.email": ["Invalid email address"],
      "tags.1.label": ["Tag label is required"],
    });

    expect(form.field("profile.name").validationState()).toBe("invalid");
    expect(form.field("profile.email").error()).toBe("Invalid email address");
    expect(form.field("tags.0.label").validationState()).toBe("valid");
    expect(form.field("tags.1.label").error()).toBe("Tag label is required");

    // Fixing field value revalidates via default revalidateOn: "change"
    form.setValue("profile.name", "Ada");
    form.setValue("profile.email", "ada@example.com");
    form.setValue("tags.1.label", "math");

    expect(form.isValid()).toBe(true);
    expect(form.field("profile.name").validationState()).toBe("valid");
  });

  it("handles Zod cross-field refinements, root errors, and z.coerce output", async () => {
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
      .refine((data) => !(data.password === "forbidden"), {
        message: "Password policy violation",
      });

    const onSubmit = vi.fn();
    const form = createForm({
      initialValues: {
        password: "secret",
        confirm: "mismatch",
        age: "25" as unknown as number,
      },
      schema,
      onSubmit,
    });

    expect(await form.submit()).toBeUndefined();
    expect(form.field("confirm").error()).toBe("Passwords do not match");
    expect(onSubmit).not.toHaveBeenCalled();

    // Fix confirm, trigger root error
    form.setValue("password", "forbidden");
    form.setValue("confirm", "forbidden");
    expect(await form.submit()).toBeUndefined();
    expect(form.rootError()).toBe("Password policy violation");

    // Valid values pass coerced numeric age (25) to onSubmit
    form.setValue("password", "super-secret");
    form.setValue("confirm", "super-secret");

    const submitted = await form.submit();
    expect(submitted).toEqual({
      password: "super-secret",
      confirm: "super-secret",
      age: 25,
    });
    expect(onSubmit).toHaveBeenCalledWith({ password: "super-secret", confirm: "super-secret", age: 25 }, form);
  });

  it("supports per-field Standard Schema and async Zod refine checks", async () => {
    const form = createForm({
      initialValues: { username: "taken", nickname: "" },
    });

    const usernameSchema = z
      .string()
      .min(3)
      .refine(async (val) => val !== "taken", {
        message: "Username is already taken",
      });

    const username = form.field("username", { validate: usernameSchema });
    const nickname = form.field("nickname", {
      validate: z.string().min(2, "Nickname too short"),
      validateOn: "blur",
    });

    expect(await username.validate()).toBe(false);
    expect(username.error()).toBe("Username is already taken");

    username.setValue("available");
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(username.error()).toBeUndefined();
    expect(username.validationState()).toBe("valid");

    nickname.handleBlur();
    expect(nickname.error()).toBe("Nickname too short");
  });
});
