import { createComponent, mount } from "@fimbul-works/seidr";
import { $input } from "@fimbul-works/seidr/html";
import { describe, expect, it } from "vitest";
import { INTERNAL } from "../constants.js";
import { createField } from "../create-field.js";
import { createForm } from "../create-form.js";
import { customSchema } from "../standard-schema/index.js";
import { createFieldElementRef } from "./create-field-element-ref.js";

describe("createFieldElementRef", () => {
  it("registers element on mount, syncs initial value, and removes element on unmount", () => {
    const container = document.createElement("div");
    let targetInput!: HTMLInputElement;
    let elementsRef!: HTMLElement[];
    let fieldStoreRef!: ReturnType<typeof createField<{ name: string }, { name: string }, ["name"]>>[typeof INTERNAL];

    const App = createComponent(() => {
      const form = createForm({
        schema: customSchema<{ name: string }>((v) => ({ value: v })),
        initialValues: { name: "Ada" },
      });
      const field = createField(form, ["name"]);
      fieldStoreRef = field[INTERNAL];
      const ref = createFieldElementRef<HTMLInputElement>(fieldStoreRef);
      targetInput = $input({ ref });
      elementsRef = fieldStoreRef.elements;
      return targetInput;
    });

    const unmount = mount(App, container);
    expect(targetInput.value).toBe("Ada");
    expect(elementsRef).toContain(targetInput);

    unmount();
    expect(fieldStoreRef.elements).toEqual([]);
  });
});
