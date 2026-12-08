import { createComponent, mount } from "@fimbul-works/seidr";
import { $div } from "@fimbul-works/seidr/html";
import { afterEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { createField } from "../create-field.js";
import { createForm } from "../create-form.js";
import { getValues, setErrors } from "../methods/index.js";
import { remove } from "./remove.js";

describe("remove", () => {
  let unmount: (() => void) | null = null;

  afterEach(() => {
    unmount?.();
    unmount = null;
  });

  it("removes the target index, shifts following fields down, and ignores out-of-range indices", () => {
    const container = document.createElement("div");
    let form!: ReturnType<typeof createForm<{ items: { label: string }[] }>>;

    const App = createComponent(() => {
      form = createForm({
        schema: z.object({ items: z.array(z.object({ label: z.string() })) }),
        initialValues: { items: [{ label: "A" }, { label: "B" }] },
      });
      createField(form, ["items", 1, "label"]);
      setErrors(form, ["items", 1, "label"], ["ErrB"]);
      return $div();
    });

    unmount = mount(App, container);

    remove(form, ["items"], -1);
    remove(form, ["items"], 5);
    expect(getValues(form).items).toHaveLength(2);

    remove(form, ["items"], 0);
    expect(getValues(form).items).toEqual([{ label: "B" }]);
    expect(form.fields.get("items.0.label")?.state().errors).toEqual(["ErrB"]);
  });
});
