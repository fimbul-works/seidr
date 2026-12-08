import { createComponent, inClient, inServer, isServer, List, mount } from "@fimbul-works/seidr";
import { $button, $div, $form, $input, $option, $select, $span, $textarea } from "@fimbul-works/seidr/html";
import { renderToString } from "@fimbul-works/seidr/ssr";
import { describeDualMode, enableClientMode } from "@fimbul-works/seidr/testing";
import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { append, createFieldArray, insert, move, prepend, remove, replace, swap } from "./array/index.js";
import { createField } from "./create-field.js";
import { createForm } from "./create-form.js";
import { handleSubmit } from "./handle-submit.js";
import { focus, formProps, getValue, getValues, reset, setErrors, setValue } from "./methods/index.js";
import { customSchema, extractFieldSchema } from "./standard-schema/index.js";
import type { FormInstance } from "./types.js";
import { debounce } from "./utils/debounce.js";
import { validate } from "./validate/index.js";

describeDualMode("createForm & createField (dual mode)", ({ getDocument, isSSR }) => {
  let container: HTMLElement | null = null;
  let cleanupUnmount: (() => void) | null = null;

  afterEach(() => {
    cleanupUnmount?.();
    cleanupUnmount = null;
    container?.remove();
    container = null;
  });

  const renderFormComponent = (factory: () => HTMLElement) => {
    const doc = getDocument();
    container = doc.createElement("div");
    doc.body.appendChild(container);
    const App = createComponent(factory);
    cleanupUnmount = mount(App, container);
    return container;
  };

  it("binds native input, textarea, select, checkbox, and radio through single field.props", async () => {
    const schema = z.object({
      name: z.string().min(1),
      bio: z.string(),
      role: z.string(),
      agree: z.boolean(),
      plan: z.string(),
    });
    type Values = z.infer<typeof schema>;

    let form!: FormInstance<Values>;

    const root = renderFormComponent(() => {
      form = createForm({
        schema,
        initialValues: {
          name: "Ada",
          bio: "Mathematician",
          role: "admin",
          agree: true,
          plan: "pro",
        },
      });

      const nameField = createField(form, ["name"]);
      const bioField = createField(form, ["bio"]);
      const roleField = createField(form, ["role"]);
      const agreeField = createField(form, ["agree"]);
      const planField = createField(form, ["plan"]);

      return $form(
        formProps(form, () => {}),
        [
          $input({ id: "name-in", value: nameField.state.as((s) => String(s.value ?? "")), ...nameField.props }),
          $textarea({ id: "bio-in", value: bioField.state.as((s) => String(s.value ?? "")), ...bioField.props }),
          $select({ id: "role-in", ...roleField.props }, [
            $option({ value: "viewer" }, "Viewer"),
            $option({ value: "admin" }, "Admin"),
          ]),
          $input({ id: "agree-in", type: "checkbox", ...agreeField.props }),
          $input({ id: "plan-free", type: "radio", value: "free", ...planField.props }),
          $input({ id: "plan-pro", type: "radio", value: "pro", ...planField.props }),
        ],
      );
    });

    const nameEl = root.querySelector("#name-in") as HTMLInputElement;
    const roleEl = root.querySelector("#role-in") as HTMLSelectElement;
    const agreeEl = root.querySelector("#agree-in") as HTMLInputElement;
    const freeEl = root.querySelector("#plan-free") as HTMLInputElement;
    const proEl = root.querySelector("#plan-pro") as HTMLInputElement;

    expect(nameEl.getAttribute("name")).toBe("name");
    expect(nameEl.getAttribute("value")).toBe("Ada");

    if (!isSSR) {
      await Promise.resolve();
      expect(roleEl.value).toBe("admin");
      expect(agreeEl.checked).toBe(true);
      expect(proEl.checked).toBe(true);
      expect(freeEl.checked).toBe(false);

      const nameField = createField(form, ["name"]);
      expect(nameField.state().value !== nameField.state().initialValue).toBe(false);

      nameEl.value = "Grace";
      nameEl.dispatchEvent(new Event("input", { bubbles: true }));
      expect(getValue(form, ["name"])).toBe("Grace");
      expect(nameField.state().isTouched).toBe(true);
      expect(nameField.state().value !== nameField.state().initialValue).toBe(true);

      agreeEl.checked = false;
      agreeEl.dispatchEvent(new Event("change", { bubbles: true }));
      expect(getValue(form, ["agree"])).toBe(false);

      freeEl.checked = true;
      freeEl.dispatchEvent(new Event("change", { bubbles: true }));
      expect(getValue(form, ["plan"])).toBe("free");

      reset(form);
      expect(getValue(form, ["name"])).toBe("Ada");
      expect(nameEl.value).toBe("Ada");
      expect(agreeEl.checked).toBe(true);
      expect(proEl.checked).toBe(true);
      expect(nameField.state().isTouched).toBe(false);
    }
  });
});

describe("seidr-form core", () => {
  let activeUnmount: (() => void) | null = null;

  const setupInComponent = <T>(fn: () => T): T => {
    let result!: T;
    const App = createComponent(() => {
      result = fn();
      return $div();
    });
    activeUnmount = mount(App, document.createElement("div"));
    return result;
  };

  afterEach(() => {
    activeUnmount?.();
    activeUnmount = null;
    vi.useRealTimers();
    enableClientMode();
  });

  it("renders valid SSR HTML with pending errors via renderToString", async () => {
    const App = createComponent(() => {
      const form = createForm({
        schema: z.object({ email: z.string().email("Invalid email") }),
        initialValues: { email: "" },
      });
      setErrors(form, ["email"], ["Invalid email"]);
      const email = createField(form, ["email"]);

      return $form(
        formProps(form, () => {}),
        [$input({ ...email.props }), $span([email.state.as((s) => s.errors[0] ?? "")])],
      );
    });

    const { html } = await renderToString(App);
    expect(html).toContain('name="email"');
    expect(html).toContain("autofocus");
    expect(html).toContain("Invalid email");
  });

  it("tracks single Value<FieldState> with initialValue/value/isTouched/errors and defaults validateOn='submit', revalidateOn='input'", async () => {
    const onValid = vi.fn();
    const onInvalid = vi.fn();

    const { form, email } = setupInComponent(() => {
      const f = createForm({
        schema: z.object({ email: z.string().email("Invalid email") }),
        initialValues: { email: "" },
      });
      return { form: f, email: createField(f, ["email"]) };
    });

    // Before submit: blur & value change mark isTouched + dirty, without prematurely validating
    setValue(form, ["email"], "bad");
    expect(email.state().isTouched).toBe(true);
    expect(email.state().initialValue).toBe("");
    expect(email.state().value).toBe("bad");
    expect(email.state().errors).toEqual([]);

    email.props.onblur(new FocusEvent("blur"));
    expect(email.state().errors).toEqual([]);

    // Submit triggers validation and surfaces errors
    await handleSubmit(form, onValid, onInvalid)();
    expect(form.state().isSubmitted).toBe(true);
    expect(email.state().errors).toEqual(["Invalid email"]);
    expect(onValid).not.toHaveBeenCalled();
    expect(onInvalid).toHaveBeenCalledTimes(1);

    // Input after submit revalidates immediately under default revalidateOn='input'
    const inputEl = document.createElement("input");
    inputEl.value = "ada@example.com";
    email.props.oninput({ target: inputEl, currentTarget: inputEl } as unknown as Event);

    await Promise.resolve();
    expect(email.state().errors).toEqual([]);
    expect(email.state().value).toBe("ada@example.com");

    await handleSubmit(form, onValid, onInvalid)();
    expect(onValid).toHaveBeenCalledWith({ email: "ada@example.com" }, undefined);
  });

  it("supports per-field validateOn keyword override mapped to on<trigger> and isolated sub-schema", async () => {
    const schema = z.object({
      username: z.string().min(3, "Too short"),
      bio: z.string().min(5, "Bio too short"),
    });

    const usernameSchema = extractFieldSchema(schema, ["username"]);
    expect(usernameSchema).toBeDefined();

    const { username, bio } = setupInComponent(() => {
      const form = createForm({
        schema,
        initialValues: { username: "ab", bio: "hi" },
        validateOn: "submit",
      });

      // Per-field override validateOn: "blur" with isolated sub-schema -> only validates username on blur
      return {
        username: createField(form, ["username"], {
          schema: usernameSchema,
          validateOn: "blur",
        }),
        bio: createField(form, ["bio"]),
      };
    });

    username.props.onblur(new FocusEvent("blur"));
    await Promise.resolve();

    expect(username.state().errors).toEqual(["Too short"]);
    expect(bio.state().errors).toEqual([]);
  });

  it("drops stale async validation results via validationId and supports customSchema + debounce + inClient/inServer", async () => {
    vi.useFakeTimers();

    const resolvers = new Map<
      string,
      (res: { value: { slug: string } } | { issues: Array<{ message: string; path: string[] }> }) => void
    >();
    const asyncSchema = customSchema<{ slug: string }, { slug: string }>(
      (val) =>
        new Promise((resolve) => {
          resolvers.set(val.slug, resolve);
        }),
    );

    const { form, slug } = setupInComponent(() => {
      const f = createForm({
        schema: asyncSchema,
        initialValues: { slug: "a" },
        validateOn: "input",
        revalidateOn: "input",
      });
      return { form: f, slug: createField(f, ["slug"]) };
    });

    const fieldErrorsView = form.state.as((s) =>
      !s.isValidating
        ? Array.from(form.fields.values())
            .filter((f) => f.state().errors.length > 0)
            .map((f) => [f.path, f.state().errors] as const)
        : [],
    );

    const debouncedSet = debounce((v: string) => setValue(form, ["slug"], v), 100);
    debouncedSet("first");
    vi.advanceTimersByTime(100);
    expect(resolvers.has("first")).toBe(true);
    expect(form.state().isValidating).toBe(true);

    debouncedSet("second");
    vi.advanceTimersByTime(100);
    expect(resolvers.has("second")).toBe(true);

    // Latest ("second") resolves valid before stale ("first") resolves with an error
    resolvers.get("second")?.({ value: { slug: "second" } });
    await vi.advanceTimersByTimeAsync(0);
    expect(form.state().isValidating).toBe(false);
    expect(slug.state().errors).toEqual([]);
    expect(fieldErrorsView()).toEqual([]);

    resolvers.get("first")?.({ issues: [{ message: "Stale taken error", path: ["slug"] }] });
    await vi.advanceTimersByTimeAsync(0);
    expect(slug.state().errors).toEqual([]);

    // Isomorphic inClient / inServer schema validation
    const serverCheck = vi.fn(async () => ({ issues: [{ message: "Server rule", path: ["slug"] }] }));
    const clientCheck = vi.fn(async () => ({ value: { slug: "ok" } }));

    const ssrMode = isServer();
    const App = createComponent(() => {
      const appServer = isServer();
      const isoForm = createForm({
        schema: customSchema<{ slug: string }, { slug: string }>(async () => {
          if (!appServer) {
            return await inClient(async () => clientCheck());
          }
          return await inServer(async () => serverCheck());
        }),
        initialValues: { slug: "ok" },
      });
      createField(isoForm, ["slug"]);
      return $div([
        inServer(async () => {
          await validate(isoForm);
          expect(isoForm.fields.get("slug")?.state().errors).toEqual(["Server rule"]);
        }),
      ]);
    });

    expect(ssrMode).toBe(false);
    await renderToString(App);
    expect(serverCheck).toHaveBeenCalledTimes(1);
    expect(clientCheck).not.toHaveBeenCalled();
  });

  it("focuses the first invalid control on failed submit, supports focus() helper, and resets isSubmitting on error", async () => {
    const root = document.createElement("div");
    document.body.appendChild(root);

    let form!: FormInstance<{ first: string; second: string }>;

    const App = createComponent(() => {
      form = createForm({
        schema: z.object({
          first: z.string().min(1, "First required"),
          second: z.string().min(1, "Second required"),
        }),
        initialValues: { first: "ok", second: "" },
      });

      const first = createField(form, ["first"]);
      const second = createField(form, ["second"]);

      return $form(
        formProps(form, () => {}),
        [
          $input({ id: "first", ...first.props }),
          $input({ id: "second", ...second.props }),
          $button({ type: "submit" }, "Save"),
        ],
      );
    });

    const unmount = mount(App, root);
    try {
      await handleSubmit(form, () => {})();
      expect(document.activeElement).toBe(root.querySelector("#second"));

      expect(focus(form, ["first"])).toBe(true);
      expect(document.activeElement).toBe(root.querySelector("#first"));

      const throwingSubmit = handleSubmit(form, async () => {
        throw new Error("Boom");
      });
      setValue(form, ["second"], "filled");
      await expect(throwingSubmit()).rejects.toThrow("Boom");
      expect(form.state().isSubmitting).toBe(false);
    } finally {
      unmount();
      root.remove();
    }
  });

  it("supports tree-shakeable field arrays (append, prepend, insert, remove, swap, move, replace) and Seidr List", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);

    let form!: FormInstance<{ items: Array<{ title: string }> }>;
    let itemsArray!: ReturnType<
      typeof createFieldArray<{ items: Array<{ title: string }> }, { items: Array<{ title: string }> }, ["items"]>
    >;

    const App = createComponent(() => {
      form = createForm({
        schema: z.object({
          items: z.array(z.object({ title: z.string().min(1, "Title required") })),
        }),
        initialValues: {
          items: [{ title: "Alpha" }, { title: "" }, { title: "Gamma" }],
        },
      });
      itemsArray = createFieldArray(form, ["items"]);

      return $div(
        List(
          itemsArray.items,
          (entry) => entry.key,
          (entryVal) => {
            const titleField = createField(form, ["items", entryVal().index, "title"]);
            return $div([$input({ ...titleField.props })]);
          },
        ),
      );
    });

    const unmount = mount(App, container);
    try {
      await validate(form);
      expect(createField(form, ["items", 1, "title"]).state().errors).toEqual(["Title required"]);

      const inputsBefore = Array.from(container.querySelectorAll("input"));
      expect(inputsBefore).toHaveLength(3);
      const secondEl = inputsBefore[1];

      // Remove row 0 -> old row 1 moves to index 0 keeping its mounted input & error
      remove(form, ["items"], 0);
      expect(getValues(form).items).toEqual([{ title: "" }, { title: "Gamma" }]);
      expect(createField(form, ["items", 0, "title"]).state().errors).toEqual(["Title required"]);

      const inputsAfter = Array.from(container.querySelectorAll("input"));
      expect(inputsAfter).toHaveLength(2);
      expect(inputsAfter[0]).toBe(secondEl);
      expect(inputsAfter[0]?.getAttribute("name")).toBe("items.0.title");

      append(form, ["items"], { title: "Delta" });
      expect(itemsArray.items()).toHaveLength(3);

      swap(form, ["items"], 0, 2);
      expect(createField(form, ["items", 2, "title"]).state().errors).toEqual(["Title required"]);

      prepend(form, ["items"], { title: "First" });
      expect(createField(form, ["items", 3, "title"]).state().errors).toEqual(["Title required"]);

      move(form, ["items"], 3, 1);
      expect(createField(form, ["items", 1, "title"]).state().errors).toEqual(["Title required"]);

      insert(form, ["items"], { title: "Inserted" }, 0);
      expect(createField(form, ["items", 2, "title"]).state().errors).toEqual(["Title required"]);

      replace(form, ["items"], [{ title: "Only" }]);
      expect(getValues(form).items).toEqual([{ title: "Only" }]);
    } finally {
      unmount();
      container.remove();
    }
  });
});
