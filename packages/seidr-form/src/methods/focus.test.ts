import { createComponent, mount } from "@fimbul-works/seidr";
import { $input } from "@fimbul-works/seidr/html";
import { afterEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { createField } from "../create-field.js";
import { createForm } from "../create-form.js";
import { focus } from "./focus.js";

describe("focus", () => {
  let root: HTMLElement | null = null;
  let unmount: (() => void) | null = null;

  afterEach(() => {
    unmount?.();
    unmount = null;
    root?.remove();
    root = null;
  });

  it("focuses the DOM control for registered paths and returns false when missing", () => {
    root = document.createElement("div");
    document.body.appendChild(root);

    let form!: ReturnType<typeof createForm<{ email: string; missing: string }>>;
    let emailInput!: HTMLInputElement;

    const App = createComponent(() => {
      form = createForm({
        schema: z.object({ email: z.string(), missing: z.string() }),
        initialValues: { email: "", missing: "" },
      });
      const email = createField(form, ["email"]);
      emailInput = $input({ ...email.props });
      return emailInput;
    });

    unmount = mount(App, root);
    expect(focus(form, ["email"])).toBe(true);
    expect(document.activeElement).toBe(emailInput);
    expect(focus(form, ["missing"])).toBe(false);
  });
});
