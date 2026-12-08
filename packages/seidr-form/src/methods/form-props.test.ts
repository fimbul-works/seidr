import { createComponent, mount } from "@fimbul-works/seidr";
import { $form } from "@fimbul-works/seidr/html";
import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { INTERNAL } from "../constants.js";
import { createForm } from "../create-form.js";
import { formProps } from "./form-props.js";

describe("formProps", () => {
  let unmount: (() => void) | null = null;

  afterEach(() => {
    unmount?.();
    unmount = null;
  });

  it("attaches noValidate, element ref tracking, and onsubmit handler", async () => {
    const container = document.createElement("div");
    const onValid = vi.fn();
    let form!: ReturnType<typeof createForm<{ name: string }>>;
    let formEl!: HTMLFormElement;

    const App = createComponent(() => {
      form = createForm({
        schema: z.object({ name: z.string().min(1) }),
        initialValues: { name: "Ada" },
      });
      formEl = $form(formProps(form, onValid));
      return formEl;
    });

    unmount = mount(App, container);
    expect(formEl.noValidate).toBe(true);
    expect(form[INTERNAL].element).toBe(formEl);

    formEl.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await Promise.resolve();
    expect(onValid).toHaveBeenCalledWith({ name: "Ada" }, expect.anything());

    unmount();
    unmount = null;
    expect(form[INTERNAL].element).toBeNull();
  });
});
