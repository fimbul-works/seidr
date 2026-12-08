import { createComponent, mount } from "@fimbul-works/seidr";
import { $div } from "@fimbul-works/seidr/html";
import { afterEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { createField } from "../create-field.js";
import { createForm } from "../create-form.js";
import { setErrors } from "./set-errors.js";

describe("setErrors", () => {
  let unmount: (() => void) | null = null;

  afterEach(() => {
    unmount?.();
    unmount = null;
  });

  it("sets and clears both pending errors and mounted field errors", () => {
    const container = document.createElement("div");
    let form!: ReturnType<typeof createForm<{ email: string; late: string }>>;

    const App = createComponent(() => {
      form = createForm({
        schema: z.object({ email: z.string(), late: z.string() }),
        initialValues: { email: "", late: "" },
      });
      createField(form, ["email"]);
      setErrors(form, ["late"], ["Deferred error"]);
      return $div();
    });

    unmount = mount(App, container);
    expect(form.state().errors).toEqual([{ message: "Deferred error", path: ["late"] }]);

    setErrors(form, ["email"], ["Taken"]);
    expect(form.fields.get("email")?.state().errors).toEqual(["Taken"]);
    expect(form.state().errors).toEqual([
      { message: "Deferred error", path: ["late"] },
      { message: "Taken", path: ["email"] },
    ]);

    setErrors(form, ["email"], []);
    expect(form.fields.get("email")?.state().errors).toEqual([]);
    expect(form.state().errors).toEqual([{ message: "Deferred error", path: ["late"] }]);

    const late = createField(form, ["late"]);
    expect(late.state().errors).toEqual(["Deferred error"]);
  });
});
