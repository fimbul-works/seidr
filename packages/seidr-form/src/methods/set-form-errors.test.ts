import { createComponent, mount } from "@fimbul-works/seidr";
import { $div } from "@fimbul-works/seidr/html";
import { afterEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { createField } from "../create-field.js";
import { createForm } from "../create-form.js";
import { setErrors } from "./set-errors.js";
import { setFormErrors } from "./set-form-errors.js";

describe("setFormErrors", () => {
  let unmount: (() => void) | null = null;

  afterEach(() => {
    unmount?.();
    unmount = null;
  });

  it("sets and clears root form errors reactively", () => {
    const container = document.createElement("div");
    let form!: ReturnType<typeof createForm<{ a: string }>>;

    const App = createComponent(() => {
      form = createForm({
        schema: z.object({ a: z.string() }),
        initialValues: { a: "" },
      });
      createField(form, ["a"]);
      return $div();
    });

    unmount = mount(App, container);
    setErrors(form, ["a"], ["Field err"]);
    setFormErrors(form, ["Submission rejected"]);
    expect(form.state().errors).toEqual([{ message: "Submission rejected" }, { message: "Field err", path: ["a"] }]);

    setFormErrors(form, []);
    expect(form.state().errors).toEqual([{ message: "Field err", path: ["a"] }]);
  });
});
