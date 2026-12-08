import { createComponent, mount } from "@fimbul-works/seidr";
import { $div } from "@fimbul-works/seidr/html";
import { afterEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { INTERNAL } from "../constants.js";
import { createField } from "../create-field.js";
import { createForm } from "../create-form.js";
import { validateIfRequired } from "./validate-if-required.js";

describe("validateIfRequired", () => {
  let unmount: (() => void) | null = null;

  afterEach(() => {
    unmount?.();
    unmount = null;
  });

  it("matches initial validateOn mode, switches to revalidateOn after submit or error, and bridges discrete controls", () => {
    const container = document.createElement("div");
    let form!: ReturnType<typeof createForm<{ email: string; agree: boolean }>>;
    let email!: ReturnType<
      typeof createField<{ email: string; agree: boolean }, { email: string; agree: boolean }, ["email"]>
    >;
    let agree!: ReturnType<
      typeof createField<{ email: string; agree: boolean }, { email: string; agree: boolean }, ["agree"]>
    >;

    const App = createComponent(() => {
      form = createForm({
        schema: z.object({
          email: z.string().email("Invalid email"),
          agree: z.literal(true, { error: "Accept" }),
        }),
        initialValues: { email: "bad", agree: false },
        validateOn: "blur",
        revalidateOn: "input",
      });
      email = createField(form, ["email"]);
      agree = createField(form, ["agree"]);
      return $div();
    });

    unmount = mount(App, container);

    // Input trigger ignored before blur under validateOn: "blur"
    validateIfRequired(form, email[INTERNAL], "input");
    expect(email.state().errors).toEqual([]);

    // Blur trigger validates initially
    validateIfRequired(form, email[INTERNAL], "blur");
    expect(email.state().errors).toEqual(["Invalid email"]);

    // Discrete control "change" bridges into revalidateOn: "input"
    validateIfRequired(form, agree[INTERNAL], "change", true);
    expect(agree.state().errors).toEqual(["Accept"]);
  });
});
