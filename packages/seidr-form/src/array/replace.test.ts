import { createComponent, mount } from "@fimbul-works/seidr";
import { $div } from "@fimbul-works/seidr/html";
import { afterEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { createForm } from "../create-form.js";
import { getValues } from "../methods/index.js";
import { createFieldArray } from "./create-field-array.js";
import { replace } from "./replace.js";

describe("replace", () => {
  let unmount: (() => void) | null = null;

  afterEach(() => {
    unmount?.();
    unmount = null;
  });

  it("replaces all array values and generates fresh keys", () => {
    const container = document.createElement("div");
    let form!: ReturnType<typeof createForm<{ tags: string[] }>>;

    const App = createComponent(() => {
      form = createForm({
        schema: z.object({ tags: z.array(z.string()) }),
        initialValues: { tags: ["a", "b"] },
      });
      return $div();
    });

    unmount = mount(App, container);
    const arr = createFieldArray(form, ["tags"]);
    const prevKey = arr.items()[0]?.key;

    replace(form, ["tags"], ["x"]);
    expect(getValues(form).tags).toEqual(["x"]);
    expect(arr.items()).toHaveLength(1);
    expect(arr.items()[0]?.key).not.toBe(prevKey);
  });
});
