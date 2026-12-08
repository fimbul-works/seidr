import { createComponent, mount } from "@fimbul-works/seidr";
import { $input } from "@fimbul-works/seidr/html";
import { afterEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { INTERNAL } from "../constants.js";
import { createField } from "../create-field.js";
import { createForm } from "../create-form.js";
import { setErrors } from "../methods/index.js";
import type { InternalFormStore } from "../types.js";
import { shiftDescendantFields } from "./shift-descendant-fields.js";

describe("shiftDescendantFields", () => {
  let unmount: (() => void) | null = null;

  afterEach(() => {
    unmount?.();
    unmount = null;
  });

  it("remaps fieldStores, handles, pendingErrors, and DOM name attributes", () => {
    const container = document.createElement("div");
    let form!: ReturnType<typeof createForm<{ items: { name: string }[]; keep: string }>>;
    let inputEl!: HTMLInputElement;

    const App = createComponent(() => {
      form = createForm({
        schema: z.object({ items: z.array(z.object({ name: z.string() })), keep: z.string() }),
        initialValues: { items: [{ name: "A" }, { name: "B" }], keep: "safe" },
      });
      createField(form, ["keep"]);
      const row1 = createField(form, ["items", 1, "name"]);
      setErrors(form, ["items", 1, "name"], ["Err"]);
      setErrors(form, ["items", 0, "name"], ["RemovedErr"]);
      inputEl = $input({ ...row1.props });
      return inputEl;
    });

    unmount = mount(App, container);
    const store = form[INTERNAL] as unknown as InternalFormStore<Record<string, unknown>, unknown>;
    shiftDescendantFields(store, ["items"], (idx) => (idx === 0 ? null : idx - 1));

    expect(store.fieldStores.has("keep")).toBe(true);
    expect(store.fieldStores.has("items.1.name")).toBe(false);
    expect(store.fieldStores.has("items.0.name")).toBe(true);
    expect(store.pendingErrors.get("items.0.name")).toEqual({ path: ["items", 0, "name"], errors: ["Err"] });
    expect(form.state().errors).toEqual([{ message: "Err", path: ["items", 0, "name"] }]);
    expect(inputEl.getAttribute("name")).toBe("items.0.name");
  });
});
