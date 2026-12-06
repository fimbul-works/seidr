import { createComponent, inClient, inServer, isServer, List, mount } from "@fimbul-works/seidr";
import { $button, $div, $form, $input, $option, $select, $span, $textarea } from "@fimbul-works/seidr/html";
import { renderToString } from "@fimbul-works/seidr/ssr";
import { describeDualMode, enableClientMode, enableSSRMode } from "@fimbul-works/seidr/testing";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createForm } from "./create-form.js";
import type { FormInstance } from "./types.js";

describeDualMode("createForm (dual mode)", ({ getDocument, isSSR }) => {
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

  it("binds native input, textarea, select, checkbox, and radio props cleanly", async () => {
    type FormFields = {
      name: string;
      bio: string;
      role: string;
      agree: boolean;
      plan: string;
    };
    type FormType = FormInstance<FormFields>;

    let form!: FormType;

    const root = renderFormComponent(() => {
      form = createForm<FormFields>({
        initialValues: {
          name: "Ada",
          bio: "Mathematician",
          role: "admin",
          agree: true,
          plan: "pro",
        },
      });

      const nameField = form.field("name");
      const bioField = form.field("bio");
      const roleField = form.field("role");
      const agreeField = form.field("agree");
      const planField = form.field("plan");

      return $form(form.formProps(), [
        $input({ id: "name-in", ...nameField.inputProps() }),
        $textarea({ id: "bio-in", ...bioField.textareaProps() }),
        $select({ id: "role-in", ...roleField.selectProps() }, [
          $option({ value: "viewer" }, "Viewer"),
          $option({ value: "admin" }, "Admin"),
        ]),
        $input({ id: "agree-in", ...agreeField.checkboxProps() }),
        $input({ id: "plan-free", ...planField.radioProps("free") }),
        $input({ id: "plan-pro", ...planField.radioProps("pro") }),
      ]);
    });

    const nameEl = root.querySelector("#name-in") as HTMLInputElement;
    const bioEl = root.querySelector("#bio-in") as HTMLTextAreaElement;
    const roleEl = root.querySelector("#role-in") as HTMLSelectElement;
    const agreeEl = root.querySelector("#agree-in") as HTMLInputElement;
    const freeEl = root.querySelector("#plan-free") as HTMLInputElement;
    const proEl = root.querySelector("#plan-pro") as HTMLInputElement;

    expect(nameEl.getAttribute("name")).toBe("name");
    expect(nameEl.getAttribute("value")).toBe("Ada");
    expect(bioEl.getAttribute("value")).toBe("Mathematician");
    expect(agreeEl.checked || agreeEl.hasAttribute("checked")).toBe(true);
    expect(proEl.checked || proEl.hasAttribute("checked")).toBe(true);
    expect(freeEl.checked).toBe(false);

    if (!isSSR) {
      await Promise.resolve();
      expect(roleEl.value).toBe("admin");

      nameEl.value = "Grace";
      nameEl.dispatchEvent(new Event("input", { bubbles: true }));
      expect(form.getValue("name")).toBe("Grace");
      expect(form.isDirty()).toBe(true);

      agreeEl.checked = false;
      agreeEl.dispatchEvent(new Event("change", { bubbles: true }));
      expect(form.getValue("agree")).toBe(false);

      freeEl.checked = true;
      freeEl.dispatchEvent(new Event("change", { bubbles: true }));
      expect(form.getValue("plan")).toBe("free");

      // Programmatic update and reset synchronize live DOM element state
      form.reset();
      expect(form.getValue("name")).toBe("Ada");
      expect(nameEl.value).toBe("Ada");
      expect(agreeEl.checked).toBe(true);
      expect(proEl.checked).toBe(true);
    }

    form.destroy();
  });
});

describe("createForm (unit & behavioral)", () => {
  afterEach(() => {
    vi.useRealTimers();
    enableClientMode();
  });

  it("renders valid SSR HTML with validation state via renderToString", async () => {
    enableSSRMode();
    try {
      const App = createComponent(() => {
        const form = createForm({
          initialValues: { email: "" },
        });
        const email = form.field("email", {
          validate: (v) => (!v ? "Email required" : undefined),
          validateOn: "mount",
        });

        return $form(form.formProps(), [$input({ ...email.inputProps() }), $span([email.error])]);
      });

      const { html } = await renderToString(App);
      expect(html).toContain('name="email"');
      expect(html).toContain('aria-invalid="true"');
      expect(html).toContain('data-invalid=""');
      expect(html).toContain("Email required");
    } finally {
      enableClientMode();
    }
  });

  it("uses default validateOn='submit' and revalidateOn='change'", async () => {
    const form = createForm({
      initialValues: { email: "" },
    });

    const email = form.field("email", {
      validate: (val) => (val.includes("@") ? undefined : "Invalid email"),
    });

    // Blur and change before submit should NOT validate under default settings
    email.setValue("bad");
    expect(email.error()).toBeUndefined();
    expect(email.validationState()).toBeUndefined();

    email.handleBlur();
    expect(email.isTouched()).toBe(true);
    expect(email.error()).toBeUndefined();

    // Submit runs validation
    const result1 = await form.submit();
    expect(result1).toBeUndefined();
    expect(form.submitCount()).toBe(1);
    expect(email.error()).toBe("Invalid email");
    expect(email.validationState()).toBe("invalid");
    expect(form.isValid()).toBe(false);

    // Change after submit immediately revalidates
    email.setValue("user@example.com");
    expect(email.error()).toBeUndefined();
    expect(email.validationState()).toBe("valid");
    expect(form.isValid()).toBe(true);

    const result2 = await form.submit();
    expect(result2).toEqual({ email: "user@example.com" });
  });

  it("respects showValidState default (true), form-level override, and per-field override", async () => {
    const form = createForm({
      initialValues: { a: "ok", b: "ok" },
      showValidState: true,
    });

    const fieldA = form.field("a");
    const fieldB = form.field("b", { showValidState: false });

    expect(fieldA.showValidState()).toBe(true);
    expect(fieldB.showValidState()).toBe(false);

    await form.validate();

    expect(fieldA.validationState()).toBe("valid");
    expect(fieldB.validationState()).toBeUndefined();
    expect(fieldB.isValid()).toBe(true);

    form.setShowValidState(false);
    expect(fieldA.validationState()).toBeUndefined();
    expect(fieldB.validationState()).toBeUndefined();

    const fieldC = form.field("c" as never, { showValidState: true });
    await fieldC.validate();
    expect(fieldC.validationState()).toBe("valid");
    form.destroy();
  });

  it("supports non-blocking warnings without invalidating the field or blocking submit", async () => {
    const onSubmit = vi.fn();
    const form = createForm({
      initialValues: { password: "" },
      onSubmit,
    });

    const password = form.field("password", {
      validate: (val) => (val.length < 4 ? "Minimum 4 characters" : undefined),
      warn: (val) => (val.length >= 4 && val.length < 10 ? "Weak password" : undefined),
    });

    // Live warnings update as user edits even with validateOn: "submit"
    password.setValue("12345");
    expect(password.warning()).toBe("Weak password");
    expect(password.error()).toBeUndefined();
    expect(form.isValid()).toBe(true);

    const submitted = await form.submit();
    expect(submitted).toEqual({ password: "12345" });
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(password.validationState()).toBe("valid");
    expect(password.warning()).toBe("Weak password");

    password.setValue("very-strong-password-123");
    expect(password.warning()).toBeUndefined();
  });

  it("debounces input validation and cancels stale async validations via AbortSignal", async () => {
    vi.useFakeTimers();

    const abortedSignals: boolean[] = [];
    const resolvers = new Map<string, (err?: string) => void>();

    const form = createForm({
      initialValues: { username: "" },
      validateOn: "input",
      revalidateOn: "input",
      debounceMs: 150,
    });

    const username = form.field("username", {
      validate: (val, ctx) =>
        new Promise<string | undefined>((resolve) => {
          ctx.signal.addEventListener("abort", () => {
            abortedSignals.push(true);
          });
          resolvers.set(val, resolve);
        }),
    });

    const el = document.createElement("input");
    const props = username.inputProps();

    el.value = "ab";
    props.oninput({ target: el } as unknown as Event);
    vi.advanceTimersByTime(100);
    expect(resolvers.size).toBe(0); // debounced

    el.value = "abc";
    props.oninput({ target: el } as unknown as Event);
    vi.advanceTimersByTime(150);
    expect(resolvers.has("abc")).toBe(true);
    expect(username.isValidating()).toBe(true);

    // Trigger newer async check while "abc" is still pending -> aborts "abc"
    el.value = "abcd";
    props.oninput({ target: el } as unknown as Event);
    vi.advanceTimersByTime(150);
    expect(abortedSignals.length).toBe(1);
    expect(resolvers.has("abcd")).toBe(true);

    // Latest finishes cleanly first, then stale resolves with an error that MUST be ignored
    resolvers.get("abcd")?.(undefined);
    await vi.advanceTimersByTimeAsync(0);
    expect(username.error()).toBeUndefined();
    expect(username.validationState()).toBe("valid");

    resolvers.get("abc")?.("Taken (stale)");
    await vi.advanceTimersByTimeAsync(0);
    expect(username.error()).toBeUndefined();
    expect(username.validationState()).toBe("valid");
  });

  it("works with isomorphic inClient()/inServer() async validators", async () => {
    const serverCheck = vi.fn(async () => "Exists in DB");
    const clientCheck = vi.fn(async () => undefined);

    const form = createForm({
      initialValues: { slug: "test" },
    });

    const server = isServer();
    form.field("slug", {
      validate: async (_val) => {
        if (!server) {
          return await inClient(async () => clientCheck());
        }
        return await inServer(async () => serverCheck());
      },
    });

    const validClient = await form.validate();
    expect(validClient).toBe(true);
    expect(clientCheck).toHaveBeenCalledTimes(1);
    expect(serverCheck).not.toHaveBeenCalled();

    let validSsr = true;
    const SsrApp = createComponent(() => {
      const ssrForm = createForm({ initialValues: { slug: "test" } });
      const ssrMode = isServer();
      const slug = ssrForm.field("slug", {
        validate: async () => {
          if (!ssrMode) {
            return await inClient(async () => clientCheck());
          }
          return await inServer(async () => serverCheck());
        },
      });
      // Kick off async SSR validation inside inServer loader/action pattern
      inServer(async () => {
        validSsr = await ssrForm.validate();
      });
      return $div([$input({ ...slug.inputProps() })]);
    });

    await renderToString(SsrApp);
    expect(validSsr).toBe(false);
    expect(serverCheck).toHaveBeenCalledTimes(1);
  });

  it("focuses the first invalid control on failed submit and resets isSubmitting on error", async () => {
    const root = document.createElement("div");
    document.body.appendChild(root);

    const form = createForm({
      initialValues: { first: "ok", second: "" },
    });

    const first = form.field("first", { validate: (v) => (!v ? "Required" : undefined) });
    const second = form.field("second", { validate: (v) => (!v ? "Required second" : undefined) });

    const App = createComponent(() =>
      $form(form.formProps(), [
        $input({ id: "first", ...first.inputProps() }),
        $input({ id: "second", ...second.inputProps() }),
        $button({ type: "submit" }, "Save"),
      ]),
    );

    const unmount = mount(App, root);
    try {
      await form.submit();
      const secondEl = root.querySelector("#second") as HTMLInputElement;
      expect(document.activeElement).toBe(secondEl);

      // Rejection inside onSubmit must reset isSubmitting back to false
      const failingForm = createForm({
        initialValues: { ok: "yes" },
        onSubmit: async () => {
          throw new Error("Network failure");
        },
      });
      await expect(failingForm.submit()).rejects.toThrow("Network failure");
      expect(failingForm.isSubmitting()).toBe(false);
    } finally {
      unmount();
      root.remove();
    }
  });

  it("handles dynamic arrays, nested error shifting, and Seidr List rendering", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);

    const form = createForm({
      initialValues: {
        items: [{ title: "Alpha" }, { title: "" }, { title: "Gamma" }],
      },
    });
    const items = form.array("items");

    const App = createComponent(() =>
      $div(
        List(
          items.entries,
          (entry) => entry.key,
          (entryVal) => {
            const idx = entryVal.as((e) => e.index);
            const titleField = items.field(idx, "title", {
              validate: (v) => (!v ? "Title required" : undefined),
            });
            return $div({ dataKey: entryVal().key }, [$input({ ...titleField.inputProps() })]);
          },
        ),
      ),
    );

    const unmount = mount(App, container);
    try {
      // Validate all rows: row 1 ("") fails
      expect(await form.validate()).toBe(false);
      expect(form.errors()["items.1.title"]).toEqual(["Title required"]);

      const inputsBefore = Array.from(container.querySelectorAll("input"));
      expect(inputsBefore).toHaveLength(3);
      const secondInputRef = inputsBefore[1];

      // Remove row 0 ("Alpha") -> old row 1 moves to index 0, keeping its DOM node & shifting error to items.0.title
      items.remove(0);
      expect(form.getValue("items")).toEqual([{ title: "" }, { title: "Gamma" }]);
      expect(form.errors()["items.0.title"]).toEqual(["Title required"]);
      expect(form.errors()["items.1.title"]).toBeUndefined();

      const inputsAfter = Array.from(container.querySelectorAll("input"));
      expect(inputsAfter).toHaveLength(2);
      expect(inputsAfter[0]).toBe(secondInputRef);
      expect(inputsAfter[0]?.getAttribute("name")).toBe("items.0.title");
      expect(inputsAfter[0]?.getAttribute("aria-invalid")).toBe("true");

      // Append, prepend, swap, move, replace, clear
      items.append({ title: "Delta" });
      expect(items.length()).toBe(3);

      items.swap(0, 2);
      expect(form.getValue("items")).toEqual([{ title: "Delta" }, { title: "Gamma" }, { title: "" }]);
      expect(form.errors()["items.2.title"]).toEqual(["Title required"]);

      items.prepend({ title: "First" });
      expect(items.length()).toBe(4);
      expect(form.errors()["items.3.title"]).toEqual(["Title required"]);

      items.move(3, 1);
      expect(form.errors()["items.1.title"]).toEqual(["Title required"]);

      items.replace([{ title: "ResetOne" }]);
      expect(form.getValue("items")).toEqual([{ title: "ResetOne" }]);
      expect(form.errors()["items.1.title"]).toBeUndefined();

      items.clear();
      expect(items.length()).toBe(0);
    } finally {
      unmount();
      container.remove();
    }
  });

  it("cleans up pending debounced validators when parent component unmounts", () => {
    vi.useFakeTimers();
    const container = document.createElement("div");
    const validator = vi.fn(() => "Error");

    const App = createComponent(() => {
      const form = createForm({
        initialValues: { code: "" },
        validateOn: "input",
        debounceMs: 200,
      });
      const code = form.field("code", { validate: validator });
      return $input({ ...code.inputProps() });
    });

    const unmount = mount(App, container);
    const input = container.querySelector("input") as HTMLInputElement;
    input.value = "12";
    input.dispatchEvent(new Event("input", { bubbles: true }));

    // Unmount before debounce elapses
    unmount();
    vi.advanceTimersByTime(500);
    expect(validator).not.toHaveBeenCalled();
  });
});
