import { createComponent, mount } from "@fimbul-works/seidr";
import { $div } from "@fimbul-works/seidr/html";
import { describe, expect, it } from "vitest";
import { INTERNAL } from "../constants.js";
import { createField } from "../create-field.js";
import { createForm } from "../create-form.js";
import { setValue } from "../methods/index.js";
import { customSchema } from "../standard-schema/index.js";
import { collectFormValues } from "./collect-form-values.js";

describe("collectFormValues", () => {
  it("merges base values with all registered field states", () => {
    const container = document.createElement("div");
    let collected: Record<string, unknown> | undefined;

    const App = createComponent(() => {
      const form = createForm({
        schema: customSchema<Record<string, unknown>>((v) => ({ value: v })),
        initialValues: { unregistered: "keep", profile: { name: "Ada" } },
      });
      createField(form, ["profile", "name"]);
      setValue(form, ["profile", "name"], "Grace");
      collected = collectFormValues(form[INTERNAL]);
      return $div();
    });

    const unmount = mount(App, container);
    expect(collected).toEqual({
      unregistered: "keep",
      profile: { name: "Grace" },
    });
    unmount();
  });
});
