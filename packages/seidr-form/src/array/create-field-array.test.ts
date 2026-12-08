import { createComponent, mount } from "@fimbul-works/seidr";
import { $div } from "@fimbul-works/seidr/html";
import { afterEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { createForm } from "../create-form.js";
import { createFieldArray } from "./create-field-array.js";

describe("createFieldArray", () => {
  let unmount: (() => void) | null = null;

  afterEach(() => {
    unmount?.();
    unmount = null;
  });

  it("initializes stable keys for initial array items and reuses existing stores", () => {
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
    const arr1 = createFieldArray(form, ["tags"]);
    const arr2 = createFieldArray(form, ["tags"]);

    expect(arr1.path).toEqual(["tags"]);
    expect(arr1.items()).toEqual([
      { key: "tags:1", index: 0 },
      { key: "tags:2", index: 1 },
    ]);
    expect(arr2.items()).toEqual(arr1.items());
  });
});
