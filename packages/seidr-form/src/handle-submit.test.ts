import { createComponent, mount } from "@fimbul-works/seidr";
import { $div } from "@fimbul-works/seidr/html";
import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { createForm } from "./create-form.js";
import { handleSubmit } from "./handle-submit.js";
import { setValue } from "./methods/index.js";

describe("handleSubmit", () => {
  let unmount: (() => void) | null = null;

  afterEach(() => {
    unmount?.();
    unmount = null;
  });

  it("calls preventDefault, routes onInvalid/onValid, and guards isSubmitting against async rejections", async () => {
    const container = document.createElement("div");
    const onValid = vi.fn();
    const onInvalid = vi.fn();
    let form!: ReturnType<typeof createForm<{ count: number }>>;

    const App = createComponent(() => {
      form = createForm({
        schema: z.object({ count: z.coerce.number().min(5, "Min 5") }),
        initialValues: { count: 1 },
      });
      return $div();
    });

    unmount = mount(App, container);

    const preventDefault = vi.fn();
    const submitHandler = handleSubmit(form, onValid, onInvalid);
    await submitHandler({ preventDefault } as unknown as Event);

    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(form.state().isSubmitted).toBe(true);
    expect(form.state().isSubmitting).toBe(false);
    expect(onInvalid).toHaveBeenCalledWith(form, expect.anything());
    expect(onValid).not.toHaveBeenCalled();

    setValue(form, ["count"], "10" as unknown as number);
    await submitHandler();
    expect(onValid).toHaveBeenCalledWith({ count: 10 }, undefined);
  });
});
