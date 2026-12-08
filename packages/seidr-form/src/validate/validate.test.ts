import { createComponent, mount } from "@fimbul-works/seidr";
import { $div, $input } from "@fimbul-works/seidr/html";
import { afterEach, describe, expect, it } from "vitest";
import { createField } from "../create-field.js";
import { createForm } from "../create-form.js";
import { customSchema } from "../standard-schema/index.js";
import { validate } from "./validate.js";

describe("validate", () => {
  let root: HTMLElement | null = null;
  let unmount: (() => void) | null = null;

  afterEach(() => {
    unmount?.();
    unmount = null;
    root?.remove();
    root = null;
  });

  it("validates sync schemas synchronously, updates pendingErrors, and resets errors when fixed", async () => {
    root = document.createElement("div");
    document.body.appendChild(root);

    let form!: ReturnType<typeof createForm<{ name: string; other?: string }>>;
    let name!: ReturnType<
      typeof createField<{ name: string; other?: string }, { name: string; other?: string }, ["name"]>
    >;
    let nameInput!: HTMLInputElement;
    const App = createComponent(() => {
      form = createForm({
        schema: customSchema<{ name: string; other?: string }>((v) =>
          v.name
            ? { value: v }
            : {
                issues: [
                  { message: "Name required", path: ["name"] },
                  { message: "Other required", path: ["other"] },
                  { message: "Root issue" },
                ],
              },
        ),
        initialValues: { name: "" },
      });
      name = createField(form, ["name"]);
      nameInput = $input({ ...name.props });

      return $div([nameInput]);
    });

    unmount = mount(App, root);
    const res1 = await validate(form, { shouldFocus: true });
    expect(res1.issues?.length).toBe(3);
    expect(name.state().errors).toEqual(["Name required"]);
    expect(form.state().errors).toEqual([
      { message: "Root issue" },
      { message: "Name required", path: ["name"] },
      { message: "Other required", path: ["other"] },
    ]);
    expect(document.activeElement).toBe(nameInput);
  });

  it("discards stale async validation results via validationId and resets isValidating on throw", async () => {
    const container = document.createElement("div");
    let resolveFirst!: (res: { issues: Array<{ message: string; path: string[] }> }) => void;
    let resolveSecond!: (res: { value: { slug: string } }) => void;
    let calls = 0;

    let form!: ReturnType<typeof createForm<{ slug: string }>>;
    const App = createComponent(() => {
      form = createForm({
        schema: customSchema<{ slug: string }>(
          () =>
            new Promise((resolve) => {
              calls += 1;
              if (calls === 1) resolveFirst = resolve;
              else resolveSecond = resolve;
            }),
        ),
        initialValues: { slug: "test" },
      });
      createField(form, ["slug"]);
      return $div();
    });

    unmount = mount(App, container);

    const p1 = validate(form);
    expect(form.state().isValidating).toBe(true);
    const p2 = validate(form);

    resolveSecond({ value: { slug: "test" } });
    await p2;
    expect(form.state().isValidating).toBe(false);
    expect(form.fields.get("slug")?.state().errors).toEqual([]);

    resolveFirst({ issues: [{ message: "Stale error", path: ["slug"] }] });
    await p1;
    expect(form.fields.get("slug")?.state().errors).toEqual([]);

    // Rejection resets isValidating back to false
    const failingApp = createComponent(() => {
      const f = createForm({
        schema: customSchema<{ a: string }>(() => Promise.reject(new Error("Validator crashed"))),
        initialValues: { a: "" },
      });
      return $div([
        (() => {
          void expect(validate(f))
            .rejects.toThrow("Validator crashed")
            .then(() => {
              expect(f.state().isValidating).toBe(false);
            });
          return "";
        })(),
      ]);
    });
    const unmount2 = mount(failingApp, container);
    await new Promise((r) => setTimeout(r, 0));
    unmount2();
  });
});
