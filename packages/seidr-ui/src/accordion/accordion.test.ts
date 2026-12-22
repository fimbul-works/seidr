import { createComponent, createValue, mount } from "@fimbul-works/seidr";
import { describeDualMode } from "@fimbul-works/seidr/testing";
import { axe } from "vi-axe";
import { afterEach, expect, it, vi } from "vitest";
import { Accordion, type AccordionItemDescriptor, createAccordion } from "./index.js";

const DEFAULT_ITEMS = [
  { value: "one", trigger: "Trigger One", content: "Content One" },
  { value: "two", trigger: "Trigger Two", content: "Content Two" },
  { value: "three", trigger: "Trigger Three", content: "Content Three" },
];

describeDualMode("Accordion", ({ getDocument, isSSR }) => {
  let target: HTMLElement;
  let unmount: () => void;

  afterEach(() => {
    unmount?.();
    target?.remove();
  });

  const setup = (factory: () => any) => {
    target = getDocument().createElement("div");
    getDocument().body.appendChild(target);
    const App = createComponent(factory);
    unmount = mount(App, target);
    return target;
  };

  it("should render default structure, semantic annotations, and WAI-ARIA attributes", () => {
    const root = setup(() =>
      Accordion({
        defaultValue: ["one"],
        items: DEFAULT_ITEMS,
      }),
    );

    const accordionRoot = root.querySelector('[data-part="Root"]')!;
    expect(accordionRoot).not.toBeNull();
    expect(accordionRoot.getAttribute("data-component")).toBe("Accordion");

    const headers = root.querySelectorAll("h3");
    expect(headers.length).toBe(3);
    expect(headers[0].getAttribute("data-component")).toBe("Accordion");
    expect(headers[0].getAttribute("data-part")).toBe("Header");

    const triggers = root.querySelectorAll("button");
    expect(triggers.length).toBe(3);

    const [firstTrigger, secondTrigger, thirdTrigger] = Array.from(triggers);

    expect(firstTrigger.getAttribute("data-component")).toBe("Accordion");
    expect(firstTrigger.getAttribute("data-part")).toBe("Trigger");
    expect(firstTrigger.getAttribute("aria-expanded")).toBe("true");
    expect(firstTrigger.hasAttribute("data-expanded")).toBe(true);
    expect(firstTrigger.hasAttribute("data-closed")).toBe(false);
    expect(firstTrigger.getAttribute("data-key")).toBe("one");

    expect(secondTrigger.getAttribute("aria-expanded")).toBe("false");
    expect(secondTrigger.hasAttribute("data-closed")).toBe(true);
    expect(secondTrigger.getAttribute("data-key")).toBe("two");

    expect(thirdTrigger.getAttribute("aria-expanded")).toBe("false");
    expect(thirdTrigger.hasAttribute("data-closed")).toBe(true);
    expect(thirdTrigger.getAttribute("data-key")).toBe("three");

    const regions = root.querySelectorAll('[role="region"]');
    expect(regions.length).toBe(3);

    const [contentOne, contentTwo, contentThree] = Array.from(regions);
    expect(contentOne.textContent).toBe("Content One");
    expect(contentOne.getAttribute("data-component")).toBe("Accordion");
    expect(contentOne.getAttribute("data-part")).toBe("Content");
    expect(contentOne.hasAttribute("hidden")).toBe(false);
    expect(contentOne.hasAttribute("data-expanded")).toBe(true);
    expect(contentOne.getAttribute("aria-labelledby")).toBe(firstTrigger.id);
    expect(firstTrigger.getAttribute("aria-controls")).toBe(contentOne.id);

    expect(contentTwo.hasAttribute("hidden")).toBe(true);
    expect(contentTwo.hasAttribute("data-closed")).toBe(true);
    expect(contentThree.hasAttribute("hidden")).toBe(true);
    expect(contentThree.hasAttribute("data-closed")).toBe(true);
  });

  it("should support fine-grained Tier 2 coordinator via createAccordion", () => {
    const root = setup(() => {
      const accordion = createAccordion({ defaultValue: ["two"] });

      return accordion.Root({}, [
        accordion.Item({ value: "one", trigger: "Title 1", content: "Body 1" }),
        accordion.Item({ value: "two", trigger: "Title 2", content: "Body 2" }),
      ]);
    });

    const triggers = root.querySelectorAll("button");
    expect(triggers.length).toBe(2);
    expect(triggers[0].getAttribute("aria-expanded")).toBe("false");
    expect(triggers[1].getAttribute("aria-expanded")).toBe("true");

    const regions = root.querySelectorAll('[role="region"]');
    expect(regions.length).toBe(2);
    expect(regions[0].hasAttribute("hidden")).toBe(true);
    expect(regions[1].hasAttribute("hidden")).toBe(false);
    expect(regions[1].hasAttribute("data-expanded")).toBe(true);
    expect(regions[1].textContent).toBe("Body 2");
  });

  it("should support createItem helper for fine-grained subcomponent instances", () => {
    const root = setup(() => {
      const accordion = createAccordion({ defaultValue: ["faq-1"] });
      const item1 = accordion.createItem({ value: "faq-1" });
      const item2 = accordion.createItem({ value: "faq-2" });

      return accordion.Root({}, [
        item1.Root({}, [item1.Header({}, [item1.Trigger({}, "FAQ 1 Question")]), item1.Content({}, "FAQ 1 Answer")]),
        item2.Root({}, [item2.Header({}, [item2.Trigger({}, "FAQ 2 Question")]), item2.Content({}, "FAQ 2 Answer")]),
      ]);
    });

    const triggers = root.querySelectorAll("button");
    expect(triggers.length).toBe(2);
    expect(triggers[0].getAttribute("aria-expanded")).toBe("true");
    expect(triggers[1].getAttribute("aria-expanded")).toBe("false");
  });

  if (!isSSR) {
    it("should toggle between items in single mode and stay open if not collapsible", () => {
      const onChangeSpy = vi.fn();
      const root = setup(() =>
        Accordion({
          onChange: onChangeSpy,
          items: DEFAULT_ITEMS,
        }),
      );

      const triggers = root.querySelectorAll("button");
      const [firstTrigger, secondTrigger] = Array.from(triggers);

      // Click first item to open
      firstTrigger.click();
      expect(firstTrigger.getAttribute("aria-expanded")).toBe("true");
      expect(onChangeSpy).toHaveBeenCalledWith(["one"]);

      // Click first item again - should NOT collapse because collapsible is false by default
      firstTrigger.click();
      expect(firstTrigger.getAttribute("aria-expanded")).toBe("true");
      expect(onChangeSpy).toHaveBeenCalledTimes(1);

      // Click second item - first closes, second opens
      secondTrigger.click();
      expect(firstTrigger.getAttribute("aria-expanded")).toBe("false");
      expect(secondTrigger.getAttribute("aria-expanded")).toBe("true");
      expect(onChangeSpy).toHaveBeenCalledWith(["two"]);
      expect(onChangeSpy).toHaveBeenCalledTimes(2);
    });

    it("should toggle open and closed in single mode when collapsible is true", () => {
      const onChangeSpy = vi.fn();
      const root = setup(() =>
        Accordion({
          collapsible: true,
          defaultValue: ["one"],
          onChange: onChangeSpy,
          items: DEFAULT_ITEMS,
        }),
      );

      const firstTrigger = root.querySelectorAll("button")[0];
      expect(firstTrigger.getAttribute("aria-expanded")).toBe("true");

      // Click open item - should collapse
      firstTrigger.click();
      expect(firstTrigger.getAttribute("aria-expanded")).toBe("false");
      expect(onChangeSpy).toHaveBeenCalledWith([]);

      // Click closed item - should reopen
      firstTrigger.click();
      expect(firstTrigger.getAttribute("aria-expanded")).toBe("true");
      expect(onChangeSpy).toHaveBeenCalledWith(["one"]);
    });

    it("should support multiple open items when multiple is true", () => {
      const onChangeSpy = vi.fn();
      const root = setup(() =>
        Accordion({
          multiple: true,
          onChange: onChangeSpy,
          items: DEFAULT_ITEMS,
        }),
      );

      const triggers = root.querySelectorAll("button");
      const [firstTrigger, secondTrigger] = Array.from(triggers);

      firstTrigger.click();
      expect(firstTrigger.getAttribute("aria-expanded")).toBe("true");
      expect(onChangeSpy).toHaveBeenCalledWith(["one"]);

      secondTrigger.click();
      expect(firstTrigger.getAttribute("aria-expanded")).toBe("true");
      expect(secondTrigger.getAttribute("aria-expanded")).toBe("true");
      expect(onChangeSpy).toHaveBeenCalledWith(["one", "two"]);

      // Collapsing first item leaves second item open
      firstTrigger.click();
      expect(firstTrigger.getAttribute("aria-expanded")).toBe("false");
      expect(secondTrigger.getAttribute("aria-expanded")).toBe("true");
      expect(onChangeSpy).toHaveBeenCalledWith(["two"]);
    });

    it("should support controlled reactive Value<string[]>", () => {
      const selectedKeys = createValue(["one"]);
      const root = setup(() =>
        Accordion({
          value: selectedKeys,
          items: DEFAULT_ITEMS,
        }),
      );

      const triggers = root.querySelectorAll("button");
      expect(triggers[0].getAttribute("aria-expanded")).toBe("true");
      expect(triggers[1].getAttribute("aria-expanded")).toBe("false");

      selectedKeys(["two"]);
      expect(triggers[0].getAttribute("aria-expanded")).toBe("false");
      expect(triggers[1].getAttribute("aria-expanded")).toBe("true");
    });

    it("should not open when item is disabled", () => {
      const root = setup(() =>
        Accordion({
          items: [
            { value: "one", trigger: "One", content: "Content 1" },
            { value: "two", trigger: "Two", content: "Content 2", disabled: true },
          ],
        }),
      );

      const triggers = root.querySelectorAll("button");
      const disabledTrigger = triggers[1];

      expect(disabledTrigger.disabled).toBe(true);
      expect(disabledTrigger.getAttribute("aria-disabled")).toBe("true");
      expect(disabledTrigger.hasAttribute("data-disabled")).toBe(true);

      disabledTrigger.click();
      expect(disabledTrigger.getAttribute("aria-expanded")).toBe("false");
    });

    it("should navigate headers via ArrowDown, ArrowUp, Home, and End keys", () => {
      const root = setup(() =>
        Accordion({
          shouldFocusWrap: true,
          items: DEFAULT_ITEMS,
        }),
      );

      const triggers = root.querySelectorAll("button");
      const [first, second, third] = Array.from(triggers);

      first.focus();
      expect(getDocument().activeElement).toBe(first);

      // ArrowDown -> second
      first.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
      expect(getDocument().activeElement).toBe(second);

      // ArrowDown -> third
      second.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
      expect(getDocument().activeElement).toBe(third);

      // ArrowDown wraps -> first
      third.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
      expect(getDocument().activeElement).toBe(first);

      // ArrowUp wraps -> third
      first.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
      expect(getDocument().activeElement).toBe(third);

      // Home -> first
      third.dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true }));
      expect(getDocument().activeElement).toBe(first);

      // End -> third
      first.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
      expect(getDocument().activeElement).toBe(third);
    });

    it("should not wrap focus when shouldFocusWrap is false", () => {
      const root = setup(() =>
        Accordion({
          shouldFocusWrap: false,
          items: DEFAULT_ITEMS,
        }),
      );

      const triggers = root.querySelectorAll("button");
      const [first, , third] = Array.from(triggers);

      first.focus();
      expect(getDocument().activeElement).toBe(first);

      // ArrowUp at start should stay at first
      first.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
      expect(getDocument().activeElement).toBe(first);

      third.focus();
      expect(getDocument().activeElement).toBe(third);

      // ArrowDown at end should stay at third
      third.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
      expect(getDocument().activeElement).toBe(third);
    });

    it("should pass axe accessibility checks", async () => {
      const root = setup(() =>
        Accordion({
          defaultValue: ["one"],
          items: DEFAULT_ITEMS,
        }),
      );

      expect(await axe(root)).toHaveNoViolations();
    });

    it("should expose CSS animation custom properties on content", () => {
      const root = setup(() =>
        Accordion({
          defaultValue: ["one"],
          items: DEFAULT_ITEMS,
        }),
      );

      const content = root.querySelector('[role="region"][data-expanded]') as HTMLElement;
      expect(content).not.toBeNull();
      expect(content.style.getPropertyValue("--seidr-accordion-content-height")).toContain(
        "var(--seidr-collapsible-content-height)",
      );
      expect(content.style.getPropertyValue("--seidr-accordion-content-width")).toContain(
        "var(--seidr-collapsible-content-width)",
      );
    });

    it("should defer hidden attribute until running Web Animations finish on collapse", async () => {
      const root = setup(() =>
        Accordion({
          collapsible: true,
          defaultValue: ["one"],
          items: DEFAULT_ITEMS,
        }),
      );

      const firstTrigger = root.querySelectorAll("button")[0];
      const content = root.querySelectorAll('[role="region"]')[0] as HTMLElement;

      let resolveAnim!: () => void;
      const finished = new Promise<void>((resolve) => {
        resolveAnim = resolve;
      });
      content.getAnimations = vi.fn(() => [{ finished } as unknown as Animation]);

      firstTrigger.click();

      expect(firstTrigger.getAttribute("aria-expanded")).toBe("false");
      expect(content.hasAttribute("data-closed")).toBe(true);
      expect(content.hasAttribute("data-animating")).toBe(true);
      expect(content.hasAttribute("hidden")).toBe(false);

      resolveAnim();
      await Promise.resolve();
      await Promise.resolve();

      expect(content.hasAttribute("data-animating")).toBe(false);
      expect(content.hasAttribute("hidden")).toBe(true);
    });

    it("should support read-only DerivedValue<string[]> without crashing", () => {
      const source = createValue(["one"]);
      const derived = source.as((v) => v);
      const onChange = vi.fn((next: string[]) => source(next));

      const root = setup(() =>
        Accordion({
          value: derived,
          onChange,
          items: DEFAULT_ITEMS,
        }),
      );

      const triggers = root.querySelectorAll("button");
      expect(triggers[0].getAttribute("aria-expanded")).toBe("true");
      expect(triggers[1].getAttribute("aria-expanded")).toBe("false");

      triggers[1].click();
      expect(onChange).toHaveBeenCalledWith(["two"]);
      expect(triggers[0].getAttribute("aria-expanded")).toBe("false");
      expect(triggers[1].getAttribute("aria-expanded")).toBe("true");
    });

    it("should respect e.defaultPrevented and sync custom trigger/content IDs", () => {
      const onChange = vi.fn();
      const root = setup(() =>
        Accordion({
          defaultValue: ["one"],
          onChange,
          items: [
            {
              value: "one",
              trigger: "Trigger One",
              content: "Content One",
              triggerProps: { id: "custom-trig-1" },
              contentProps: { id: "custom-panel-1" },
            },
            {
              value: "two",
              trigger: "Trigger Two",
              content: "Content Two",
              triggerProps: {
                onclick: (e) => e.preventDefault(),
              },
            },
          ],
        }),
      );

      const triggers = root.querySelectorAll("button");
      const contentOne = root.querySelector('[role="region"]')!;

      expect(triggers[0].id).toBe("custom-trig-1");
      expect(contentOne.id).toBe("custom-panel-1");
      expect(triggers[0].getAttribute("aria-controls")).toBe("custom-panel-1");
      expect(contentOne.getAttribute("aria-labelledby")).toBe("custom-trig-1");

      triggers[1].click();
      expect(onChange).not.toHaveBeenCalled();
      expect(triggers[1].getAttribute("aria-expanded")).toBe("false");
    });

    it("should reactively update List items in-place when observable items change", () => {
      const items = createValue<AccordionItemDescriptor[]>([
        { value: "one", trigger: "Initial Title", content: "Initial Content", disabled: false },
        { value: "two", trigger: "Second Title", content: "Second Content", disabled: false },
      ]);

      const root = setup(() =>
        Accordion({
          defaultValue: ["one"],
          items,
        }),
      );

      const triggers = root.querySelectorAll("button");
      expect(triggers[0].textContent).toBe("Initial Title");
      expect(triggers[1].disabled).toBe(false);

      items([
        { value: "one", trigger: "Updated Title", content: "Updated Content", disabled: false },
        { value: "two", trigger: "Second Title", content: "Second Content", disabled: true },
      ]);

      const updatedTriggers = root.querySelectorAll("button");
      expect(updatedTriggers[0]).toBe(triggers[0]);
      expect(updatedTriggers[0].textContent).toBe("Updated Title");
      expect(updatedTriggers[1].disabled).toBe(true);
      expect(updatedTriggers[1].getAttribute("aria-disabled")).toBe("true");
      expect(root.querySelector('[role="region"]')?.textContent).toBe("Updated Content");
    });
  }
});
