import { createComponent, createValue, mount } from "@fimbul-works/seidr";
import { describeDualMode } from "@fimbul-works/seidr/testing";
import { axe } from "vi-axe";
import { afterEach, expect, it, vi } from "vitest";
import { Collapsible, createCollapsible } from "./index.js";

const TRIGGER_TEXT = "Toggle Trigger";
const CONTENT_TEXT = "Collapsible Content Area";

describeDualMode("Collapsible", ({ getDocument, isSSR }) => {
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

  it("should render collapsed by default with always-mounted hidden content and correct aria attributes", () => {
    const root = setup(() =>
      Collapsible({
        trigger: TRIGGER_TEXT,
        children: CONTENT_TEXT,
      }),
    );

    const trigger = root.querySelector("button")!;
    expect(trigger).not.toBeNull();
    expect(trigger.textContent).toBe(TRIGGER_TEXT);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(trigger.hasAttribute("data-closed")).toBe(true);
    expect(trigger.hasAttribute("data-expanded")).toBe(false);

    const content = root.querySelector('[data-part="Content"]') as HTMLElement;
    expect(content).not.toBeNull();
    expect(content.textContent).toBe(CONTENT_TEXT);
    expect(content.hasAttribute("hidden")).toBe(true);
    expect(content.hasAttribute("data-closed")).toBe(true);
    expect(content.hasAttribute("data-expanded")).toBe(false);
    expect(trigger.getAttribute("aria-controls")).toBe(content.id);
  });

  it("should support defaultOpen: true", () => {
    const root = setup(() =>
      Collapsible({
        defaultOpen: true,
        trigger: TRIGGER_TEXT,
        children: CONTENT_TEXT,
      }),
    );

    const trigger = root.querySelector("button")!;
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(trigger.hasAttribute("data-expanded")).toBe(true);

    const content = root.querySelector('[data-part="Content"]') as HTMLElement;
    expect(content).not.toBeNull();
    expect(content.textContent).toBe(CONTENT_TEXT);
    expect(content.hasAttribute("hidden")).toBe(false);
    expect(content.hasAttribute("data-expanded")).toBe(true);
    expect(trigger.getAttribute("aria-controls")).toBe(content.id);
  });

  it("should support pre-bound instance factory createCollapsible", () => {
    const root = setup(() => {
      const col = createCollapsible({ defaultOpen: true });
      return col.Root({}, [col.Trigger({}, TRIGGER_TEXT), col.Content({}, CONTENT_TEXT)]);
    });

    const trigger = root.querySelector("button")!;
    expect(trigger.getAttribute("aria-expanded")).toBe("true");

    const content = root.querySelector('[data-part="Content"]') as HTMLElement;
    expect(content).not.toBeNull();
    expect(content.textContent).toBe(CONTENT_TEXT);
    expect(content.hasAttribute("hidden")).toBe(false);
    expect(trigger.getAttribute("aria-controls")).toBe(content.id);
  });

  if (!isSSR) {
    it("should toggle hidden attribute and datasets when clicking the trigger", () => {
      const onOpenChange = vi.fn();
      const root = setup(() =>
        Collapsible({
          onOpenChange,
          trigger: TRIGGER_TEXT,
          children: CONTENT_TEXT,
        }),
      );

      const trigger = root.querySelector("button")!;
      const content = root.querySelector('[data-part="Content"]') as HTMLElement;
      expect(trigger.getAttribute("aria-expanded")).toBe("false");
      expect(content.hasAttribute("hidden")).toBe(true);

      // Open
      trigger.click();
      expect(trigger.getAttribute("aria-expanded")).toBe("true");
      expect(trigger.hasAttribute("data-expanded")).toBe(true);
      expect(trigger.hasAttribute("data-closed")).toBe(false);
      expect(content.hasAttribute("hidden")).toBe(false);
      expect(content.hasAttribute("data-expanded")).toBe(true);
      expect(onOpenChange).toHaveBeenCalledWith(true);

      // Close (instant when no CSS animations are running)
      trigger.click();
      expect(trigger.getAttribute("aria-expanded")).toBe("false");
      expect(trigger.hasAttribute("data-closed")).toBe(true);
      expect(trigger.hasAttribute("data-expanded")).toBe(false);
      expect(content.hasAttribute("hidden")).toBe(true);
      expect(content.hasAttribute("data-closed")).toBe(true);
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });

    it("should not open when disabled", () => {
      const onOpenChange = vi.fn();
      const root = setup(() =>
        Collapsible({
          disabled: true,
          onOpenChange,
          trigger: TRIGGER_TEXT,
          children: CONTENT_TEXT,
        }),
      );

      const trigger = root.querySelector("button")!;
      const content = root.querySelector('[data-part="Content"]') as HTMLElement;
      expect(trigger.hasAttribute("disabled")).toBe(true);
      expect(trigger.hasAttribute("data-disabled")).toBe(true);

      trigger.click();
      expect(trigger.getAttribute("aria-expanded")).toBe("false");
      expect(content.hasAttribute("hidden")).toBe(true);
      expect(onOpenChange).not.toHaveBeenCalled();
    });

    it("should support controlled reactive Value<boolean>", () => {
      const open = createValue(false);
      const onOpenChange = vi.fn((val: boolean) => open(val));
      const root = setup(() =>
        Collapsible({
          open,
          onOpenChange,
          trigger: TRIGGER_TEXT,
          children: CONTENT_TEXT,
        }),
      );

      const trigger = root.querySelector("button")!;
      const content = root.querySelector('[data-part="Content"]') as HTMLElement;
      expect(trigger.getAttribute("aria-expanded")).toBe("false");
      expect(content.hasAttribute("hidden")).toBe(true);

      trigger.click();
      expect(open()).toBe(true);
      expect(trigger.getAttribute("aria-expanded")).toBe("true");
      expect(content.hasAttribute("hidden")).toBe(false);

      open(false);
      expect(trigger.getAttribute("aria-expanded")).toBe("false");
      expect(content.hasAttribute("hidden")).toBe(true);
    });

    it("should allow rejecting controlled Value<boolean> updates inside onOpenChange", () => {
      const open = createValue(false);
      const onOpenChange = vi.fn((next: boolean) => {
        if (next) return; // block opening
        open(next);
      });
      const root = setup(() =>
        Collapsible({
          open,
          onOpenChange,
          trigger: TRIGGER_TEXT,
          children: CONTENT_TEXT,
        }),
      );

      const trigger = root.querySelector("button")!;
      const content = root.querySelector('[data-part="Content"]') as HTMLElement;

      trigger.click();
      expect(onOpenChange).toHaveBeenCalledWith(true);
      expect(open()).toBe(false);
      expect(trigger.getAttribute("aria-expanded")).toBe("false");
      expect(content.hasAttribute("hidden")).toBe(true);
    });

    it("should not close content when clicking the trigger and collapsible is open controlled (literal)", () => {
      const onOpenChange = vi.fn();
      const root = setup(() =>
        Collapsible({
          open: true,
          onOpenChange,
          trigger: TRIGGER_TEXT,
          children: CONTENT_TEXT,
        }),
      );

      const trigger = root.querySelector("button")!;
      const content = root.querySelector('[data-part="Content"]') as HTMLElement;
      expect(trigger.getAttribute("aria-expanded")).toBe("true");
      expect(content.hasAttribute("hidden")).toBe(false);

      trigger.click();
      // In controlled static mode, content stays open, but onOpenChange was notified
      expect(trigger.getAttribute("aria-expanded")).toBe("true");
      expect(content.hasAttribute("hidden")).toBe(false);
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });

    it("should measure offsetHeight and offsetWidth into CSS custom properties", () => {
      const root = setup(() =>
        Collapsible({
          trigger: TRIGGER_TEXT,
          children: CONTENT_TEXT,
        }),
      );

      const trigger = root.querySelector("button")!;
      const content = root.querySelector('[data-part="Content"]') as HTMLElement;

      Object.defineProperty(content, "offsetHeight", { value: 140, configurable: true });
      Object.defineProperty(content, "offsetWidth", { value: 320, configurable: true });

      trigger.click();

      expect(content.style.getPropertyValue("--seidr-collapsible-content-height")).toBe("140px");
      expect(content.style.getPropertyValue("--seidr-collapsible-content-width")).toBe("320px");
    });

    it("should flush layout while hidden after measuring before revealing on open", () => {
      const root = setup(() =>
        Collapsible({
          trigger: TRIGGER_TEXT,
          children: CONTENT_TEXT,
        }),
      );

      const trigger = root.querySelector("button")!;
      const content = root.querySelector('[data-part="Content"]') as HTMLElement;

      const reads: Array<{ hidden: boolean; animating: boolean; expanded: boolean }> = [];
      Object.defineProperty(content, "offsetHeight", {
        configurable: true,
        get() {
          reads.push({
            hidden: content.hidden,
            animating: content.hasAttribute("data-animating"),
            expanded: content.hasAttribute("data-expanded"),
          });
          return 140;
        },
      });

      trigger.click();

      expect(reads).toEqual([
        { hidden: false, animating: false, expanded: true },
        { hidden: true, animating: false, expanded: true },
        { hidden: false, animating: true, expanded: true },
      ]);
    });

    it("should flush layout at concrete expanded height before applying data-closed on close", () => {
      const root = setup(() =>
        Collapsible({
          defaultOpen: true,
          trigger: TRIGGER_TEXT,
          children: CONTENT_TEXT,
        }),
      );

      const trigger = root.querySelector("button")!;
      const content = root.querySelector('[data-part="Content"]') as HTMLElement;

      const reads: Array<{
        expanded: boolean;
        closed: boolean;
        animating: boolean;
        transitionDuration: string;
      }> = [];
      Object.defineProperty(content, "offsetHeight", {
        configurable: true,
        get() {
          reads.push({
            expanded: content.hasAttribute("data-expanded"),
            closed: content.hasAttribute("data-closed"),
            animating: content.hasAttribute("data-animating"),
            transitionDuration: content.style.transitionDuration,
          });
          return 140;
        },
      });

      trigger.click();

      expect(reads).toEqual([
        { expanded: true, closed: false, animating: false, transitionDuration: "0s" },
        { expanded: true, closed: false, animating: true, transitionDuration: "0s" },
        { expanded: false, closed: true, animating: true, transitionDuration: "" },
      ]);
    });

    it("should defer hidden attribute until running Web Animations finish on close", async () => {
      const root = setup(() =>
        Collapsible({
          defaultOpen: true,
          trigger: TRIGGER_TEXT,
          children: CONTENT_TEXT,
        }),
      );

      const trigger = root.querySelector("button")!;
      const content = root.querySelector('[data-part="Content"]') as HTMLElement;

      let resolveAnim!: () => void;
      const finished = new Promise<void>((resolve) => {
        resolveAnim = resolve;
      });
      content.getAnimations = vi.fn(() => [{ finished } as unknown as Animation]);

      trigger.click();

      expect(trigger.getAttribute("aria-expanded")).toBe("false");
      expect(content.hasAttribute("data-closed")).toBe(true);
      expect(content.hasAttribute("data-animating")).toBe(true);
      expect(content.hasAttribute("hidden")).toBe(false);

      resolveAnim();
      await Promise.resolve();
      await Promise.resolve();

      expect(content.hasAttribute("data-animating")).toBe(false);
      expect(content.hasAttribute("hidden")).toBe(true);
    });

    it("should cancel stale close hide when reopened mid-animation", async () => {
      const root = setup(() =>
        Collapsible({
          defaultOpen: true,
          trigger: TRIGGER_TEXT,
          children: CONTENT_TEXT,
        }),
      );

      const trigger = root.querySelector("button")!;
      const content = root.querySelector('[data-part="Content"]') as HTMLElement;

      let resolveClose!: () => void;
      const closeFinished = new Promise<void>((resolve) => {
        resolveClose = resolve;
      });
      let resolveOpen!: () => void;
      const openFinished = new Promise<void>((resolve) => {
        resolveOpen = resolve;
      });

      let callCount = 0;
      content.getAnimations = vi.fn(() => {
        callCount += 1;
        return [{ finished: callCount === 1 ? closeFinished : openFinished } as unknown as Animation];
      });

      // Start closing
      trigger.click();
      expect(content.hasAttribute("data-animating")).toBe(true);
      expect(content.hasAttribute("hidden")).toBe(false);

      // Reopen mid-close
      trigger.click();
      expect(trigger.getAttribute("aria-expanded")).toBe("true");
      expect(content.hasAttribute("data-expanded")).toBe(true);
      expect(content.hasAttribute("hidden")).toBe(false);

      // Resolving stale close animation must not clear data-animating or hide content
      resolveClose();
      await Promise.resolve();
      await Promise.resolve();
      expect(content.hasAttribute("data-animating")).toBe(true);
      expect(content.hasAttribute("hidden")).toBe(false);

      // Resolving current open animation clears data-animating and leaves content visible
      resolveOpen();
      await Promise.resolve();
      await Promise.resolve();
      expect(content.hasAttribute("data-animating")).toBe(false);
      expect(content.hasAttribute("hidden")).toBe(false);
    });

    it("should pass axe accessibility checks", async () => {
      const root = setup(() =>
        Collapsible({
          id: "accessible-collapsible",
          defaultOpen: true,
          trigger: TRIGGER_TEXT,
          children: CONTENT_TEXT,
        }),
      );

      expect(await axe(root)).toHaveNoViolations();
    });

    it("should not crash with read-only DerivedValue open and should call onOpenChange", () => {
      const source = createValue(false);
      const derivedOpen = source.as((v) => v);
      const onOpenChange = vi.fn((next: boolean) => source(next));

      const root = setup(() =>
        Collapsible({
          open: derivedOpen,
          onOpenChange,
          trigger: TRIGGER_TEXT,
          children: CONTENT_TEXT,
        }),
      );

      const trigger = root.querySelector("button")!;
      trigger.click();
      expect(onOpenChange).toHaveBeenCalledWith(true);
      expect(source()).toBe(true);
      expect(trigger.getAttribute("aria-expanded")).toBe("true");
    });

    it("should respect e.defaultPrevented and local disabled on CollapsibleTrigger", () => {
      const onOpenChange = vi.fn();
      const root = setup(() =>
        Collapsible({
          onOpenChange,
          trigger: TRIGGER_TEXT,
          triggerProps: {
            onclick: (e) => e.preventDefault(),
          },
          children: CONTENT_TEXT,
        }),
      );

      const trigger = root.querySelector("button")!;
      trigger.click();
      expect(trigger.getAttribute("aria-expanded")).toBe("false");
      expect(onOpenChange).not.toHaveBeenCalled();

      const rootDisabled = setup(() =>
        Collapsible({
          onOpenChange,
          trigger: TRIGGER_TEXT,
          triggerProps: { disabled: true },
          children: CONTENT_TEXT,
        }),
      );
      const disabledBtn = rootDisabled.querySelector("button")!;
      disabledBtn.click();
      expect(disabledBtn.getAttribute("aria-expanded")).toBe("false");
      expect(onOpenChange).not.toHaveBeenCalled();
    });

    it("should forward custom root and content IDs cleanly", () => {
      const root = setup(() =>
        Collapsible({
          defaultOpen: true,
          rootProps: { id: "custom-root-id" },
          contentProps: { id: "custom-content-id" },
          trigger: TRIGGER_TEXT,
          children: CONTENT_TEXT,
        }),
      );

      const rootEl = root.querySelector('[data-part="Root"]')!;
      const trigger = root.querySelector("button")!;
      const content = root.querySelector('[data-part="Content"]')!;

      expect(rootEl.id).toBe("custom-root-id");
      expect(content.id).toBe("custom-content-id");
      expect(trigger.getAttribute("aria-controls")).toBe("custom-content-id");
    });
  }
});
