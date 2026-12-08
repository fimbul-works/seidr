import { createComponent, mount } from "@fimbul-works/seidr";
import { $form } from "@fimbul-works/seidr/html";
import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { createForm } from "../create-form.js";
import { formProps } from "./form-props.js";
import { submit } from "./submit.js";

describe("submit", () => {
  let root: HTMLElement | null = null;
  let unmount: (() => void) | null = null;

  afterEach(() => {
    unmount?.();
    unmount = null;
    root?.remove();
    root = null;
  });

  it("invokes requestSubmit on the attached form element", async () => {
    root = document.createElement("div");
    document.body.appendChild(root);
    const onValid = vi.fn();
    let form!: ReturnType<typeof createForm<{ ok: boolean }>>;

    const App = createComponent(() => {
      form = createForm({
        schema: z.object({ ok: z.boolean() }),
        initialValues: { ok: true },
      });
      return $form(formProps(form, onValid));
    });

    unmount = mount(App, root);
    submit(form);
    await Promise.resolve();
    expect(onValid).toHaveBeenCalledWith({ ok: true }, expect.anything());
  });
});
