import { createComponent, mount } from "@fimbul-works/seidr";
import { $div } from "@fimbul-works/seidr/html";
import { afterEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { createField } from "../create-field.js";
import { createForm } from "../create-form.js";
import { setValue } from "../methods/index.js";
import { readCurrentArray } from "./read-current-array.js";

describe("readCurrentArray", () => {
  let unmount: (() => void) | null = null;

  afterEach(() => {
    unmount?.();
    unmount = null;
  });

  it("reads base array merged with nested mutated field values", () => {
    const container = document.createElement("div");
    let form!: ReturnType<typeof createForm<{ items: { label: string }[]; tags: string[] }>>;

    const App = createComponent(() => {
      form = createForm({
        schema: z.object({ items: z.array(z.object({ label: z.string() })), tags: z.array(z.string()) }),
        initialValues: { items: [{ label: "Old" }], tags: ["x"] },
      });
      createField(form, ["items", 0, "label"]);
      createField(form, ["tags", 0]);
      setValue(form, ["items", 0, "label"], "New");
      setValue(form, ["tags", 0], "y");
      return $div();
    });

    unmount = mount(App, container);
    expect(readCurrentArray(form, ["items"])).toEqual([{ label: "New" }]);
    expect(readCurrentArray(form, ["tags"])).toEqual(["y"]);
  });
});
