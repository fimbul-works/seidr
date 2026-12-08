import { createComponent, mount } from "@fimbul-works/seidr";
import { $div } from "@fimbul-works/seidr/html";
import { afterEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { createField } from "../create-field.js";
import { createForm } from "../create-form.js";
import { getValues, setErrors } from "../methods/index.js";
import { move } from "./move.js";

describe("move", () => {
  let unmount: (() => void) | null = null;

  afterEach(() => {
    unmount?.();
    unmount = null;
  });

  it("moves items forward and backward while preserving descendant errors", () => {
    const container = document.createElement("div");
    let form!: ReturnType<typeof createForm<{ items: { label: string }[] }>>;

    const App = createComponent(() => {
      form = createForm({
        schema: z.object({ items: z.array(z.object({ label: z.string() })) }),
        initialValues: { items: [{ label: "A" }, { label: "B" }, { label: "C" }] },
      });
      createField(form, ["items", 0, "label"]);
      setErrors(form, ["items", 0, "label"], ["ErrA"]);
      return $div();
    });

    unmount = mount(App, container);

    move(form, ["items"], 0, 2);
    expect(getValues(form).items).toEqual([{ label: "B" }, { label: "C" }, { label: "A" }]);
    expect(form.fields.get("items.2.label")?.state().errors).toEqual(["ErrA"]);

    move(form, ["items"], 2, 1);
    expect(getValues(form).items).toEqual([{ label: "B" }, { label: "A" }, { label: "C" }]);
    expect(form.fields.get("items.1.label")?.state().errors).toEqual(["ErrA"]);
  });
});
