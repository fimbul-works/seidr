import { createComponent, mount } from "@fimbul-works/seidr";
import { $div } from "@fimbul-works/seidr/html";
import { afterEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { createField } from "../create-field.js";
import { createForm } from "../create-form.js";
import { getValues } from "./get-values.js";
import { setValue } from "./set-value.js";

describe("getValues", () => {
  let unmount: (() => void) | null = null;

  afterEach(() => {
    unmount?.();
    unmount = null;
  });

  it("returns merged values across unregistered initial properties and mutated fields", () => {
    const container = document.createElement("div");
    let form!: ReturnType<typeof createForm<{ name: string; role: string }>>;

    const App = createComponent(() => {
      form = createForm({
        schema: z.object({ name: z.string(), role: z.string() }),
        initialValues: { name: "Ada", role: "admin" },
      });
      createField(form, ["name"]);
      return $div();
    });

    unmount = mount(App, container);
    setValue(form, ["name"], "Grace");
    expect(getValues(form)).toEqual({ name: "Grace", role: "admin" });
  });
});
