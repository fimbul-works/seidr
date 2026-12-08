import { createComponent, mount } from "@fimbul-works/seidr";
import { $div } from "@fimbul-works/seidr/html";
import { afterEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { createForm } from "../create-form.js";
import { ensureArrayStore } from "./ensure-array-store.js";

describe("ensureArrayStore", () => {
  let unmount: (() => void) | null = null;

  afterEach(() => {
    unmount?.();
    unmount = null;
  });

  it("creates and caches an InternalArrayStore keyed by tuple path", () => {
    const container = document.createElement("div");
    let form!: ReturnType<typeof createForm<{ list: string[] }>>;

    const App = createComponent(() => {
      form = createForm({
        schema: z.object({ list: z.array(z.string()) }),
        initialValues: { list: ["one"] },
      });
      return $div();
    });

    unmount = mount(App, container);
    const store1 = ensureArrayStore(form, ["list"]);
    const store2 = ensureArrayStore(form, ["list"]);
    expect(store1).toBe(store2);
    expect(store1.items()).toEqual([{ key: "list:1", index: 0 }]);
  });
});
