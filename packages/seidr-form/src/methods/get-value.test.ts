import { createComponent, mount } from "@fimbul-works/seidr";
import { $div } from "@fimbul-works/seidr/html";
import { afterEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { createField } from "../create-field.js";
import { createForm } from "../create-form.js";
import { getValue } from "./get-value.js";

describe("getValue", () => {
  let unmount: (() => void) | null = null;

  afterEach(() => {
    unmount?.();
    unmount = null;
  });

  it("reads registered and unregistered field values by tuple path", () => {
    const container = document.createElement("div");
    let form!: ReturnType<typeof createForm<{ user: { name: string }; extra: number }>>;

    const App = createComponent(() => {
      form = createForm({
        schema: z.object({ user: z.object({ name: z.string() }), extra: z.number() }),
        initialValues: { user: { name: "Ada" }, extra: 7 },
      });
      createField(form, ["user", "name"]);
      return $div();
    });

    unmount = mount(App, container);
    expect(getValue(form, ["user", "name"])).toBe("Ada");
    expect(getValue(form, ["extra"])).toBe(7);
  });
});
