import {
  type CleanupFunction,
  createComponent,
  createRef,
  createValue,
  mount,
  type SeidrChild,
} from "@fimbul-works/seidr";
import { describeDualMode } from "@fimbul-works/seidr/testing";
import { axe } from "vi-axe";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as TooltipExports from "./index.js";
import { createTooltip, Tooltip } from "./index.js";
import { resetTooltipGlobalState } from "./use-tooltip.js";

describeDualMode("Tooltip", ({ getDocument, isSSR }) => {
  let target: HTMLElement;
  let unmount: CleanupFunction | undefined;

  const setup = (factory: () => SeidrChild) => {
    const doc = getDocument();
    target = doc.createElement("div");
    doc.body.appendChild(target);
    const App = createComponent(factory, "App");
    unmount = mount(App, target);
    return target;
  };

  beforeEach(() => {
    resetTooltipGlobalState();
  });

  afterEach(() => {
    unmount?.();
    unmount = undefined;
    target?.remove();
    resetTooltipGlobalState();
  });

  it("renders default structure, roles, root id, and semantic data attributes (Tier 1)", () => {
    const root = setup(() =>
      Tooltip({
        id: "test-tooltip",
        defaultOpen: true,
        trigger: "Hover me",
        content: "Helpful hint",
      }),
    );

    const rootEl = root.querySelector("[data-component='Tooltip'][data-part='Root']") as HTMLElement;
    expect(rootEl).not.toBeNull();
    expect(rootEl.id).toBe("test-tooltip");
    expect(rootEl.hasAttribute("data-expanded")).toBe(true);
    expect(rootEl.hasAttribute("data-closed")).toBe(false);

    const triggerEl = root.querySelector("[data-component='Tooltip'][data-part='Trigger']") as HTMLElement;
    expect(triggerEl).not.toBeNull();
    expect(triggerEl.tagName).toBe("BUTTON");
    expect(triggerEl.getAttribute("type")).toBe("button");
    expect(triggerEl.getAttribute("aria-describedby")).toBe("test-tooltip-content");

    const contentEl = root.querySelector("[data-component='Tooltip'][data-part='Content']") as HTMLElement;
    expect(contentEl).not.toBeNull();
    expect(contentEl.getAttribute("role")).toBe("tooltip");
    expect(contentEl.getAttribute("id")).toBe("test-tooltip-content");
    expect(contentEl.textContent).toContain("Helpful hint");
  });

  it("supports props.children in Tier 1 and does not leak TooltipFactory from public exports", () => {
    expect("TooltipFactory" in TooltipExports).toBe(false);

    const root = setup(() =>
      Tooltip({
        id: "children-tooltip",
        defaultOpen: true,
        trigger: "Trigger",
        children: "Body via children prop",
      }),
    );

    const contentEl = root.querySelector("[data-part='Content']") as HTMLElement;
    expect(contentEl).not.toBeNull();
    expect(contentEl.textContent).toContain("Body via children prop");
  });

  it("supports fine-grained composition via createTooltip (Tier 2)", () => {
    const root = setup(() => {
      const tip = createTooltip({ id: "tier2-tooltip", defaultOpen: true });
      return tip.Root({}, [tip.Trigger({}, "Button Trigger"), tip.Content({}, ["Custom tooltip body", tip.Arrow()])]);
    });

    const rootEl = root.querySelector("[data-part='Root']") as HTMLElement;
    const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
    const contentEl = root.querySelector("[data-part='Content']") as HTMLElement;
    const arrowEl = root.querySelector("[data-part='Arrow']") as HTMLElement;

    expect(rootEl.id).toBe("tier2-tooltip");
    expect(triggerEl).not.toBeNull();
    expect(contentEl).not.toBeNull();
    expect(arrowEl).not.toBeNull();
    expect(contentEl.textContent).toContain("Custom tooltip body");
  });

  it("preserves user style alongside CSS transform-origin custom property in TooltipContent", () => {
    const root = setup(() =>
      Tooltip({
        id: "styled-tooltip",
        defaultOpen: true,
        trigger: "Styled",
        content: "Styled body",
        contentProps: {
          style: { maxWidth: "240px", padding: "8px" },
        },
      }),
    );

    const contentEl = root.querySelector("[data-part='Content']") as HTMLElement;
    expect(contentEl).not.toBeNull();
    expect(contentEl.style.maxWidth).toBe("240px");
    expect(contentEl.style.padding).toBe("8px");
    expect(contentEl.style.position).toBe("relative");
    expect(contentEl.style.getPropertyValue("--seidr-tooltip-content-transform-origin")).toBe(
      "var(--seidr-popper-content-transform-origin)",
    );
  });

  if (!isSSR) {
    describe("Browser Interactivity", () => {
      it("disabled Tooltip leaves trigger button enabled and clickable while suppressing the tooltip popup", () => {
        const onClick = vi.fn();
        const tooltipDisabled = createValue(true);

        const root = setup(() =>
          Tooltip({
            id: "disabled-tooltip",
            disabled: tooltipDisabled,
            openDelay: 0,
            trigger: "Clickable Action",
            triggerProps: { onclick: onClick },
            content: "Suppressed Tooltip",
          }),
        );

        const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLButtonElement;
        expect(triggerEl).not.toBeNull();
        expect(triggerEl.disabled).toBe(false);
        expect(triggerEl.hasAttribute("disabled")).toBe(false);
        expect(triggerEl.hasAttribute("aria-disabled")).toBe(false);
        expect(triggerEl.hasAttribute("data-disabled")).toBe(false);

        // Trigger button remains clickable!
        triggerEl.click();
        expect(onClick).toHaveBeenCalledTimes(1);

        // Hover and focus do NOT open the disabled tooltip
        triggerEl.dispatchEvent(new PointerEvent("pointerenter", { bubbles: true, pointerType: "mouse" }));
        expect(root.querySelector("[data-part='Content']")).toBeNull();

        triggerEl.dispatchEvent(new FocusEvent("focus"));
        expect(root.querySelector("[data-part='Content']")).toBeNull();

        // Re-enabling tooltip allows it to open again
        tooltipDisabled(false);
        triggerEl.dispatchEvent(new FocusEvent("focus"));
        expect(root.querySelector("[data-part='Content']")).not.toBeNull();
      });

      it("local disabled prop on TooltipTrigger disables button or sets aria-disabled on non-button tags", () => {
        const root = setup(() => {
          const btnTip = createTooltip({ id: "local-btn-tip", openDelay: 0 });
          const spanTip = createTooltip({ id: "local-span-tip", openDelay: 0 });
          return btnTip.Root({}, [
            btnTip.Trigger({ id: "local-btn", disabled: true }, "Disabled Button"),
            btnTip.Content({}, "Btn tip"),
            spanTip.Trigger({ as: "span", id: "local-span", disabled: true }, "Disabled Span"),
            spanTip.Content({}, "Span tip"),
          ]);
        });

        const btnEl = root.querySelector("#local-btn") as HTMLButtonElement;
        expect(btnEl.disabled).toBe(true);
        expect(btnEl.hasAttribute("data-disabled")).toBe(true);
        expect(btnEl.hasAttribute("aria-disabled")).toBe(false);

        const spanEl = root.querySelector("#local-span") as HTMLSpanElement;
        expect(spanEl.hasAttribute("disabled")).toBe(false);
        expect(spanEl.getAttribute("aria-disabled")).toBe("true");
        expect(spanEl.hasAttribute("data-disabled")).toBe(true);

        // Disabled span trigger suppresses tooltip popup
        spanEl.dispatchEvent(new PointerEvent("pointerenter", { bubbles: true, pointerType: "mouse" }));
        expect(root.querySelector("[data-part='Content']")).toBeNull();
      });

      it("opens after openDelay on pointerenter and closes after closeDelay on pointerleave", () => {
        vi.useFakeTimers();
        try {
          const root = setup(() =>
            Tooltip({
              id: "hover-tooltip",
              openDelay: 500,
              closeDelay: 200,
              trigger: "Hover Target",
              content: "Tooltip Content",
            }),
          );

          const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
          expect(root.querySelector("[data-part='Content']")).toBeNull();

          triggerEl.dispatchEvent(new PointerEvent("pointerenter", { bubbles: true, pointerType: "mouse" }));
          vi.advanceTimersByTime(300);
          expect(root.querySelector("[data-part='Content']")).toBeNull();

          vi.advanceTimersByTime(200);
          expect(root.querySelector("[data-part='Content']")).not.toBeNull();
          expect(triggerEl.getAttribute("aria-describedby")).toBe("hover-tooltip-content");

          // Pointer leaves trigger
          triggerEl.dispatchEvent(new PointerEvent("pointerleave", { bubbles: true, pointerType: "mouse" }));
          vi.advanceTimersByTime(100);
          expect(root.querySelector("[data-part='Content']")).not.toBeNull();

          vi.advanceTimersByTime(100);
          expect(root.querySelector("[data-part='Content']")).toBeNull();
          expect(triggerEl.getAttribute("aria-describedby")).toBeNull();
        } finally {
          vi.useRealTimers();
        }
      });

      it("opens immediately on keyboard focus and closes immediately on blur", () => {
        const root = setup(() =>
          Tooltip({
            id: "focus-tooltip",
            openDelay: 700,
            trigger: "Focus Target",
            content: "Keyboard Tooltip",
          }),
        );

        const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
        expect(root.querySelector("[data-part='Content']")).toBeNull();

        triggerEl.dispatchEvent(new FocusEvent("focus"));
        expect(root.querySelector("[data-part='Content']")).not.toBeNull();

        triggerEl.dispatchEvent(new FocusEvent("blur"));
        expect(root.querySelector("[data-part='Content']")).toBeNull();
      });

      it("closes immediately when trigger is clicked or Escape is pressed", () => {
        const root = setup(() =>
          Tooltip({
            id: "esc-tooltip",
            defaultOpen: true,
            trigger: "Click or Esc",
            content: "Dismissible Tooltip",
          }),
        );

        expect(root.querySelector("[data-part='Content']")).not.toBeNull();

        getDocument().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        expect(root.querySelector("[data-part='Content']")).toBeNull();

        // Reopen via focus, then close via click
        const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
        triggerEl.dispatchEvent(new FocusEvent("focus"));
        expect(root.querySelector("[data-part='Content']")).not.toBeNull();

        triggerEl.click();
        expect(root.querySelector("[data-part='Content']")).toBeNull();
      });

      it("skips openDelay when moving between multiple tooltips within skipDelayDuration", () => {
        vi.useFakeTimers();
        try {
          const container = setup(() => {
            const t1 = createTooltip({ id: "t1", openDelay: 600, closeDelay: 200, skipDelayDuration: 300 });
            const t2 = createTooltip({ id: "t2", openDelay: 600, closeDelay: 200, skipDelayDuration: 300 });
            return t1.Root({}, [
              t1.Trigger({ id: "btn-1" }, "One"),
              t1.Content({ id: "cnt-1" }, "Tip One"),
              t2.Trigger({ id: "btn-2" }, "Two"),
              t2.Content({ id: "cnt-2" }, "Tip Two"),
            ]);
          });

          const btn1 = container.querySelector("#btn-1") as HTMLElement;
          const btn2 = container.querySelector("#btn-2") as HTMLElement;

          // Hover first tooltip -> waits full 600ms
          btn1.dispatchEvent(new PointerEvent("pointerenter", { bubbles: true, pointerType: "mouse" }));
          vi.advanceTimersByTime(600);
          expect(container.querySelector("#cnt-1")).not.toBeNull();
          expect(btn1.getAttribute("aria-describedby")).toBe("cnt-1");

          // Move to second tooltip -> opens immediately (0ms) and closes first tooltip!
          btn1.dispatchEvent(new PointerEvent("pointerleave", { bubbles: true, pointerType: "mouse" }));
          btn2.dispatchEvent(new PointerEvent("pointerenter", { bubbles: true, pointerType: "mouse" }));

          expect(container.querySelector("#cnt-1")).toBeNull();
          expect(container.querySelector("#cnt-2")).not.toBeNull();
          expect(btn2.getAttribute("aria-describedby")).toBe("cnt-2");
        } finally {
          vi.useRealTimers();
        }
      });

      it("cleans up all warmup, cooldown, skip-delay, and close timers on unmount", () => {
        vi.useFakeTimers();
        try {
          const onOpenChange = vi.fn();
          const root = setup(() =>
            Tooltip({
              id: "timer-leak-tooltip",
              openDelay: 500,
              closeDelay: 300,
              skipDelayDuration: 400,
              onOpenChange,
              trigger: "Hover Target",
              content: "Leaked Timer Check",
            }),
          );

          const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;

          // Case 1: Unmount while warmup timer is pending
          triggerEl.dispatchEvent(new PointerEvent("pointerenter", { bubbles: true, pointerType: "mouse" }));
          expect(vi.getTimerCount()).toBeGreaterThan(0);

          unmount?.();
          unmount = undefined;
          target.remove();

          expect(vi.getTimerCount()).toBe(0);
          vi.advanceTimersByTime(1000);
          expect(onOpenChange).not.toHaveBeenCalled();

          // Case 2: Open, then leave (schedules close + cooldown + skip-delay), then unmount
          const root2 = setup(() =>
            Tooltip({
              id: "timer-leak-tooltip-2",
              openDelay: 100,
              closeDelay: 300,
              skipDelayDuration: 400,
              onOpenChange,
              trigger: "Hover Target 2",
              content: "Leaked Timer Check 2",
            }),
          );

          const triggerEl2 = root2.querySelector("[data-part='Trigger']") as HTMLElement;
          triggerEl2.dispatchEvent(new PointerEvent("pointerenter", { bubbles: true, pointerType: "mouse" }));
          vi.advanceTimersByTime(100);
          expect(onOpenChange).toHaveBeenCalledWith(true);

          triggerEl2.dispatchEvent(new PointerEvent("pointerleave", { bubbles: true, pointerType: "mouse" }));
          expect(vi.getTimerCount()).toBeGreaterThan(0);

          (unmount as CleanupFunction | undefined)?.();
          unmount = undefined;
          target.remove();

          expect(vi.getTimerCount()).toBe(0);
          vi.advanceTimersByTime(1000);
          expect(onOpenChange).toHaveBeenCalledTimes(1);
        } finally {
          vi.useRealTimers();
        }
      });

      it("supports controlled open state (writable Value and read-only DerivedValue) without desync", () => {
        const onOpenChange = vi.fn();
        const controlledSource = createValue(false);
        const derivedOpen = controlledSource.as((v) => v);

        const root = setup(() =>
          Tooltip({
            id: "controlled-tooltip",
            open: derivedOpen,
            onOpenChange,
            trigger: "Controlled Trigger",
            content: "Controlled Body",
          }),
        );

        const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
        expect(root.querySelector("[data-part='Content']")).toBeNull();

        // Focus requests open via onOpenChange without mutating read-only DerivedValue
        triggerEl.dispatchEvent(new FocusEvent("focus"));
        expect(onOpenChange).toHaveBeenCalledWith(true);
        expect(root.querySelector("[data-part='Content']")).toBeNull();

        // Updating source opens the tooltip
        controlledSource(true);
        expect(root.querySelector("[data-part='Content']")).not.toBeNull();
        expect(triggerEl.getAttribute("aria-describedby")).toBe("controlled-tooltip-content");

        // Blur requests close via onOpenChange
        triggerEl.dispatchEvent(new FocusEvent("blur"));
        expect(onOpenChange).toHaveBeenCalledWith(false);
        expect(root.querySelector("[data-part='Content']")).not.toBeNull();

        controlledSource(false);
        expect(root.querySelector("[data-part='Content']")).toBeNull();
        expect(triggerEl.getAttribute("aria-describedby")).toBeNull();
      });

      it("only syncs aria-describedby while open, combining user ariaDescribedBy", () => {
        const root = setup(() =>
          Tooltip({
            id: "desc-tooltip",
            openDelay: 0,
            closeDelay: 0,
            trigger: "Desc Trigger",
            triggerProps: { ariaDescribedBy: "external-help" },
            contentProps: { id: "custom-desc-id" },
            content: "Tooltip body",
          }),
        );

        const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;

        // Closed: content is unmounted and aria-describedby only contains user's external ID
        expect(root.querySelector("[data-part='Content']")).toBeNull();
        expect(triggerEl.getAttribute("aria-describedby")).toBe("external-help");

        // Opening mounts content and attaches custom content ID alongside external ID
        triggerEl.dispatchEvent(new FocusEvent("focus"));
        const contentEl = root.querySelector("[data-part='Content']") as HTMLElement;
        expect(contentEl).not.toBeNull();
        expect(contentEl.id).toBe("custom-desc-id");
        expect(contentEl.hasAttribute("data-expanded")).toBe(true);
        expect(triggerEl.getAttribute("aria-describedby")).toBe("custom-desc-id external-help");

        // Closing unmounts content and removes tooltip content ID while keeping external ID
        triggerEl.dispatchEvent(new FocusEvent("blur"));
        expect(root.querySelector("[data-part='Content']")).toBeNull();
        expect(triggerEl.getAttribute("aria-describedby")).toBe("external-help");
      });

      it("forwards user refs via composeRefs and clears them on unmount", () => {
        const triggerRef = createRef<HTMLButtonElement>();
        const contentRef = createRef<HTMLDivElement>();

        const root = setup(() =>
          Tooltip({
            id: "ref-tooltip",
            defaultOpen: true,
            trigger: "Ref Trigger",
            triggerProps: { ref: triggerRef },
            content: "Ref Content",
            contentProps: { ref: contentRef },
          }),
        );

        const triggerEl = root.querySelector("[data-part='Trigger']");
        const contentEl = root.querySelector("[data-part='Content']");

        expect(triggerRef()).toBe(triggerEl);
        expect(contentRef()).toBe(contentEl);

        // Close tooltip -> contentRef clears to null while triggerRef stays mounted
        triggerEl?.dispatchEvent(new FocusEvent("blur"));
        expect(contentRef()).toBeNull();
        expect(triggerRef()).toBe(triggerEl);

        // Unmount -> triggerRef clears to null
        unmount?.();
        unmount = undefined;
        expect(triggerRef()).toBeNull();
      });

      it("supports portaling tooltip content via Tier 1 portalTarget and Tier 2 Portal without mutating portalTarget", () => {
        const portalHost = getDocument().createElement("div");
        getDocument().body.appendChild(portalHost);

        try {
          const root = setup(() =>
            Tooltip({
              id: "portal-tooltip",
              portalTarget: portalHost,
              trigger: "Portaled",
              content: "Portaled Tooltip Text",
            }),
          );

          const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
          triggerEl.dispatchEvent(new FocusEvent("focus"));

          expect(root.querySelector("[data-part='Content']")).toBeNull();
          expect(portalHost.querySelector("[data-part='Content']")).not.toBeNull();
          expect(portalHost.querySelector("[data-part='Content']")?.textContent).toContain("Portaled Tooltip Text");

          unmount?.();
          unmount = undefined;
          target.remove();

          // Tier 2 Option A Portal ownership check
          let capturedInstance: ReturnType<typeof createTooltip> | undefined;
          const tier2Root = setup(() => {
            const tip = createTooltip({ id: "tier2-portal", portalTarget: portalHost });
            capturedInstance = tip;
            return tip.Root({}, [
              tip.Trigger({}, "Tier 2 Portaled"),
              tip.Portal({}, tip.Content({}, "Tier 2 Portal Body")),
            ]);
          });

          expect(capturedInstance?.portalTarget).toBe(portalHost);
          expect(portalHost.querySelector("[data-part='Content']")).toBeNull();

          const tier2Trigger = tier2Root.querySelector("[data-part='Trigger']") as HTMLElement;
          tier2Trigger.dispatchEvent(new FocusEvent("focus"));

          expect(tier2Root.querySelector("[data-part='Content']")).toBeNull();
          expect(portalHost.querySelector("[data-part='Content']")?.textContent).toContain("Tier 2 Portal Body");
          expect(capturedInstance?.portalTarget).toBe(portalHost);
        } finally {
          portalHost.remove();
        }
      });

      it("has no accessibility violations (axe)", async () => {
        const root = setup(() =>
          Tooltip({
            id: "axe-tooltip",
            defaultOpen: true,
            trigger: "Accessible Trigger",
            content: "Accessible Tooltip Description",
          }),
        );

        expect(await axe(root)).toHaveNoViolations();
      });
    });
  }
});
