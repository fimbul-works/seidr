import { createComponent, createValue, mount } from "@fimbul-works/seidr";
import { describeDualMode } from "@fimbul-works/seidr/testing";
import { afterEach, expect, it, vi } from "vitest";
import { Button } from "./button.js";

describeDualMode("Button", ({ getDocument, isSSR }) => {
  let container: HTMLElement;
  let unmount: () => void;

  afterEach(() => {
    unmount?.();
    container?.remove();
  });

  const setup = (factory: () => HTMLElement) => {
    container = getDocument().createElement("div");
    getDocument().body.appendChild(container);
    unmount = mount(createComponent(factory), container);
    return container.firstElementChild as HTMLElement;
  };

  it("forwards role and tabIndex on native <button>", () => {
    const tabIndex = createValue(-1);
    const el = setup(() => Button({ role: "menuitem", tabIndex }, "Menu Item"));

    expect(el.tagName.toLowerCase()).toBe("button");
    expect(el.getAttribute("data-component")).toBe("Button");
    expect(el.getAttribute("role")).toBe("menuitem");
    expect(el.tabIndex).toBe(-1);

    tabIndex(0);
    expect(el.tabIndex).toBe(0);
  });

  it("recognizes reactive type on native <input>", () => {
    const type = createValue("submit");
    const el = setup(() => Button({ as: "input", type, value: "Send" }));

    expect(el.tagName.toLowerCase()).toBe("input");
    expect(el.hasAttribute("role")).toBe(false);
    expect(el.getAttribute("type")).toBe("submit");
  });

  it("sets role='button', tabIndex=0, and reactive disabled attributes on non-native element", () => {
    const disabled = createValue(false);
    const el = setup(() => Button({ as: "div", disabled }, "Div Button"));

    expect(el.getAttribute("role")).toBe("button");
    expect(el.tabIndex).toBe(0);
    expect(el.hasAttribute("aria-disabled")).toBe(false);
    expect(el.hasAttribute("data-disabled")).toBe(false);

    disabled(true);
    expect(el.getAttribute("aria-disabled")).toBe("true");
    expect(el.getAttribute("data-disabled")).toBe("");
    expect(el.hasAttribute("tabindex")).toBe(false);
  });

  if (!isSSR) {
    it("blocks click and user onclick when disabled", () => {
      const onclick = vi.fn();
      const el = setup(() => Button({ as: "div", disabled: true, onclick }, "Disabled"));

      el.click();
      expect(onclick).not.toHaveBeenCalled();
    });

    it("invokes userOnKeyDown/userOnKeyUp before synthetic click and respects defaultPrevented", () => {
      const order: string[] = [];
      const onclick = vi.fn(() => order.push("click"));
      let prevent = false;

      const el = setup(() =>
        Button(
          {
            as: "div",
            onclick,
            onkeydown: (e) => {
              order.push(`keydown:${e.key}`);
              if (prevent) e.preventDefault();
            },
            onkeyup: (e) => {
              order.push(`keyup:${e.key}`);
              if (prevent) e.preventDefault();
            },
          },
          "Key Button",
        ),
      );

      el.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
      expect(order).toEqual(["keydown:Enter", "click"]);

      order.length = 0;
      el.dispatchEvent(new KeyboardEvent("keyup", { key: " ", bubbles: true, cancelable: true }));
      expect(order).toEqual(["keyup: ", "click"]);

      order.length = 0;
      prevent = true;
      el.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
      el.dispatchEvent(new KeyboardEvent("keyup", { key: " ", bubbles: true, cancelable: true }));
      expect(order).toEqual(["keydown:Enter", "keyup: "]);
      expect(onclick).toHaveBeenCalledTimes(2);
    });

    it("does not preventDefault on Space keydown when non-native button is disabled", () => {
      const el = setup(() => Button({ as: "div", disabled: true }, "Disabled Div"));
      const ev = new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true });

      el.dispatchEvent(ev);
      expect(ev.defaultPrevented).toBe(false);
    });
  }
});
