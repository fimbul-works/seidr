import { createComponent, mount } from "@fimbul-works/seidr";
import { $div } from "@fimbul-works/seidr/html";
import { afterEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { createForm } from "../create-form.js";
import { getValues } from "../methods/index.js";
import { prepend } from "./prepend.js";

describe("prepend", () => {
  let unmount: (() => void) | null = null;

  afterEach(() => {
    unmount?.();
    unmount = null;
  });

  it("prepends items to index 0 of an array field", () => {
    const container = document.createElement("div");
    let form!: ReturnType<typeof createForm<{ tags: string[] }>>;

    const App = createComponent(() => {
      form = createForm({
        schema: z.object({ tags: z.array(z.string()) }),
        initialValues: { tags: ["b"] },
      });
      return $div();
    });

    unmount = mount(App, container);
    prepend(form, ["tags"], "a");
    expect(getValues(form).tags).toEqual(["a", "b"]);
  });
});
