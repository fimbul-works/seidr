import { createComponent, mount } from "@fimbul-works/seidr";
import { $div } from "@fimbul-works/seidr/html";
import { afterEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { INTERNAL } from "../constants.js";
import { createField } from "../create-field.js";
import { createForm } from "../create-form.js";
import { customSchema } from "../standard-schema/index.js";
import { validateFieldStore } from "./validate-field-store.js";

describe("validateFieldStore", () => {
  let unmount: (() => void) | null = null;

  afterEach(() => {
    unmount?.();
    unmount = null;
  });

  it("validates isolated async sub-schema and drops stale field responses", async () => {
    const container = document.createElement("div");
    let resolveSlow!: (r: { issues: Array<{ message: string }> }) => void;
    let resolveFast!: (r: { value: string }) => void;
    let call = 0;

    let form!: ReturnType<typeof createForm<{ username: string; other: string }>>;
    let username!: ReturnType<
      typeof createField<{ username: string; other: string }, { username: string; other: string }, ["username"]>
    >;

    const App = createComponent(() => {
      form = createForm({
        schema: z.object({ username: z.string().min(3), other: z.string().min(5, "Other invalid") }),
        initialValues: { username: "a", other: "" },
      });
      username = createField(form, ["username"], {
        schema: customSchema<string>(
          () =>
            new Promise((resolve) => {
              call += 1;
              if (call === 1) resolveSlow = resolve;
              else resolveFast = resolve;
            }),
        ),
      });
      createField(form, ["other"]);
      return $div();
    });

    unmount = mount(App, container);

    const p1 = validateFieldStore(form, username[INTERNAL]);
    expect(form.state().isValidating).toBe(true);
    const p2 = validateFieldStore(form, username[INTERNAL]);

    resolveFast({ value: "valid" });
    await p2;
    expect(form.state().isValidating).toBe(false);
    expect(username.state().errors).toEqual([]);

    resolveSlow({ issues: [{ message: "Stale field error" }] });
    await p1;
    expect(username.state().errors).toEqual([]);
    expect(form.state().errors).toEqual([]);
    // Isolated validation does NOT trigger errors on sibling `other`
    expect(form.fields.get("other")?.state().errors).toEqual([]);

    // Isolated error updates form.state().errors reactively and clears when valid
    const p3 = validateFieldStore(form, username[INTERNAL]);
    resolveFast({ issues: [{ message: "Taken" }] } as unknown as { value: string });
    await p3;
    expect(username.state().errors).toEqual(["Taken"]);
    expect(form.state().errors).toEqual([{ message: "Taken", path: ["username"] }]);

    const p4 = validateFieldStore(form, username[INTERNAL]);
    resolveFast({ value: "valid" });
    await p4;
    expect(username.state().errors).toEqual([]);
    expect(form.state().errors).toEqual([]);
  });
});
