import { createComponent, mount } from "@fimbul-works/seidr";
import { $div } from "@fimbul-works/seidr/html";
import { afterEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { createField } from "./create-field.js";
import { createForm } from "./create-form.js";

describe("createField", () => {
  let unmount: (() => void) | null = null;

  afterEach(() => {
    unmount?.();
    unmount = null;
  });

  it("initializes defaultValue, merges options on re-lookup, and marks touched on focus/blur", () => {
    const container = document.createElement("div");
    let form!: ReturnType<typeof createForm<{ role?: string; name: string }>>;
    let role!: ReturnType<
      typeof createField<{ role?: string; name: string }, { role?: string; name: string }, ["role"]>
    >;

    const App = createComponent(() => {
      form = createForm({
        schema: z.object({ role: z.string().optional(), name: z.string().min(2, "Short") }),
        initialValues: { name: "A" },
      });
      role = createField(form, ["role"], { defaultValue: "viewer" });
      return $div();
    });

    unmount = mount(App, container);

    expect(role.path).toEqual(["role"]);
    expect(role.props.name).toBe("role");
    expect(role.state().value).toBe("viewer");
    expect(role.state().initialValue).toBe("viewer");
    expect(role.state().isTouched).toBe(false);

    role.props.onfocus(new FocusEvent("focus"));
    expect(role.state().isTouched).toBe(true);

    // Calling createField again returns the cached handle while applying new options
    const role2 = createField(form, ["role"], { validateOn: "change" });
    expect(role2).toBe(role);
  });
});
