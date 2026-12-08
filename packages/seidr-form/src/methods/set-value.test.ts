import { createComponent, mount } from "@fimbul-works/seidr";
import { $input } from "@fimbul-works/seidr/html";
import { afterEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { createField } from "../create-field.js";
import { createForm } from "../create-form.js";
import { setValue } from "./set-value.js";

describe("setValue", () => {
  let unmount: (() => void) | null = null;

  afterEach(() => {
    unmount?.();
    unmount = null;
  });

  it("updates field state, syncs mounted DOM control, and honors shouldTouch/shouldValidate", () => {
    const container = document.createElement("div");
    let form!: ReturnType<typeof createForm<{ title: string }>>;
    let title!: ReturnType<typeof createField<{ title: string }, { title: string }, ["title"]>>;
    let inputEl!: HTMLInputElement;

    const App = createComponent(() => {
      form = createForm({
        schema: z.object({ title: z.string().min(3, "Too short") }),
        initialValues: { title: "abc" },
        validateOn: "input",
      });
      title = createField(form, ["title"]);
      inputEl = $input({ ...title.props });
      return inputEl;
    });

    unmount = mount(App, container);

    setValue(form, ["title"], "a", { shouldTouch: false, shouldValidate: false });
    expect(title.state().value).toBe("a");
    expect(title.state().isTouched).toBe(false);
    expect(title.state().errors).toEqual([]);
    expect(inputEl.value).toBe("a");

    setValue(form, ["title"], "ab");
    expect(title.state().isTouched).toBe(true);
    expect(title.state().errors).toEqual(["Too short"]);
    expect(inputEl.value).toBe("ab");
  });
});
