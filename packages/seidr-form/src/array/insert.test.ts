import { createComponent, mount } from "@fimbul-works/seidr";
import { $div } from "@fimbul-works/seidr/html";
import { afterEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { createField } from "../create-field.js";
import { createForm } from "../create-form.js";
import { getValues, setErrors } from "../methods/index.js";
import { createFieldArray } from "./create-field-array.js";
import { insert } from "./insert.js";

describe("insert", () => {
  let unmount: (() => void) | null = null;

  afterEach(() => {
    unmount?.();
    unmount = null;
  });

  it("inserts an item at a given index and shifts subsequent field errors", () => {
    const container = document.createElement("div");
    let form!: ReturnType<typeof createForm<{ items: { title: string }[] }>>;

    const App = createComponent(() => {
      form = createForm({
        schema: z.object({ items: z.array(z.object({ title: z.string() })) }),
        initialValues: { items: [{ title: "First" }, { title: "Third" }] },
      });
      createField(form, ["items", 1, "title"]);
      setErrors(form, ["items", 1, "title"], ["Err"]);
      return $div();
    });

    unmount = mount(App, container);
    const arr = createFieldArray(form, ["items"]);
    const oldSecondKey = arr.items()[1]?.key;

    insert(form, ["items"], { title: "Second" }, 1);
    expect(getValues(form).items).toEqual([{ title: "First" }, { title: "Second" }, { title: "Third" }]);
    expect(arr.items()[2]?.key).toBe(oldSecondKey);
    expect(form.fields.get("items.2.title")?.state().errors).toEqual(["Err"]);
  });
});
