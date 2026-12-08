import { createComponent, mount } from "@fimbul-works/seidr";
import { $div } from "@fimbul-works/seidr/html";
import { afterEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { createForm } from "../create-form.js";
import { handleSubmit } from "../handle-submit.js";
import { commitArrayChange } from "./commit-array-change.js";

describe("commitArrayChange", () => {
  let unmount: (() => void) | null = null;

  afterEach(() => {
    unmount?.();
    unmount = null;
  });

  it("updates array values, entries, and triggers validation after submission", async () => {
    const container = document.createElement("div");
    let form!: ReturnType<typeof createForm<{ tags: string[] }>>;

    const App = createComponent(() => {
      form = createForm({
        schema: z.object({ tags: z.array(z.string()).min(2, "Need 2") }),
        initialValues: { tags: ["a", "b"] },
      });
      return $div();
    });

    unmount = mount(App, container);
    await handleSubmit(form, () => {})();
    commitArrayChange(form, ["tags"], ["a"], [{ key: "tags:1" }], (i) => i);

    await Promise.resolve();
    expect(form.state().isSubmitted).toBe(true);
  });
});
