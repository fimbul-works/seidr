import { createComponent, createRef, createValue, mount, type SeidrChild } from "@fimbul-works/seidr";
import { describeDualMode } from "@fimbul-works/seidr/testing";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { createHoverCard, HoverCard } from "./index.js";

describeDualMode("HoverCard", ({ getDocument, isSSR }) => {
  let target: HTMLElement;
  let unmount: (() => void) | undefined;

  const setup = (factory: () => SeidrChild) => {
    const doc = getDocument();
    target = doc.createElement("div");
    doc.body.appendChild(target);
    const App = createComponent(factory, "App");
    unmount = mount(App, target);
    return target;
  };

  afterEach(() => {
    unmount?.();
    unmount = undefined;
    target?.remove();
  });

  it("renders default structure and semantic data attributes (Tier 1)", () => {
    const root = setup(() =>
      HoverCard({
        id: "test-hovercard",
        defaultOpen: true,
        href: "https://example.com",
        trigger: "@fimbul-works",
        content: "Rich profile preview card",
      }),
    );

    const rootEl = root.querySelector("[data-component='HoverCard'][data-part='Root']") as HTMLElement;
    expect(rootEl).not.toBeNull();
    expect(rootEl.id).toBe("test-hovercard");
    expect(rootEl.hasAttribute("data-expanded")).toBe(true);

    const triggerEl = root.querySelector("[data-component='HoverCard'][data-part='Trigger']") as HTMLElement;
    expect(triggerEl).not.toBeNull();
    expect(triggerEl.tagName).toBe("A");
    expect(triggerEl.getAttribute("href")).toBe("https://example.com");
    expect(triggerEl.textContent).toBe("@fimbul-works");

    const contentEl = root.querySelector("[data-component='HoverCard'][data-part='Content']") as HTMLElement;
    expect(contentEl).not.toBeNull();
    expect(contentEl.textContent).toContain("Rich profile preview card");
  });

  it("supports fine-grained composition via createHoverCard (Tier 2)", () => {
    const root = setup(() => {
      const hc = createHoverCard({ id: "tier2-hc", defaultOpen: true });
      return hc.Root({}, [
        hc.Trigger({ href: "#shader" }, "Shader Preview"),
        hc.Content({}, ["GLSL Fragment Shader Preview", hc.Arrow()]),
      ]);
    });

    const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
    const contentEl = root.querySelector("[data-part='Content']") as HTMLElement;
    const arrowEl = root.querySelector("[data-part='Arrow']") as HTMLElement;

    expect(triggerEl).not.toBeNull();
    expect(contentEl).not.toBeNull();
    expect(arrowEl).not.toBeNull();
    expect(contentEl.textContent).toContain("GLSL Fragment Shader Preview");
  });

  if (!isSSR) {
    describe("Browser Interactivity", () => {
      it("opens after openDelay on pointerenter and cancels opening on early pointerleave", () => {
        vi.useFakeTimers();
        try {
          const root = setup(() =>
            HoverCard({
              id: "hover-hc",
              openDelay: 400,
              closeDelay: 200,
              trigger: "@seidr",
              content: "Seidr Reactive Framework",
            }),
          );

          const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
          expect(root.querySelector("[data-part='Content']")).toBeNull();

          // Enter and leave before openDelay completes
          triggerEl.dispatchEvent(new PointerEvent("pointerenter", { bubbles: true, pointerType: "mouse" }));
          vi.advanceTimersByTime(200);
          triggerEl.dispatchEvent(new PointerEvent("pointerleave", { bubbles: true, pointerType: "mouse" }));
          vi.advanceTimersByTime(300);
          expect(root.querySelector("[data-part='Content']")).toBeNull();

          // Enter and stay for full 400ms
          triggerEl.dispatchEvent(new PointerEvent("pointerenter", { bubbles: true, pointerType: "mouse" }));
          vi.advanceTimersByTime(400);
          expect(root.querySelector("[data-part='Content']")).not.toBeNull();
        } finally {
          vi.useRealTimers();
        }
      });

      it("stays open when focus moves from trigger into interactive elements inside HoverCardContent", () => {
        vi.useFakeTimers();
        try {
          let innerBtn!: HTMLButtonElement;
          const root = setup(() => {
            const hc = createHoverCard({
              id: "focus-hc",
              openDelay: 200,
              closeDelay: 200,
            });
            innerBtn = getDocument().createElement("button");
            innerBtn.textContent = "Follow";

            return hc.Root({}, [hc.Trigger({ href: "#profile" }, "@seidr"), hc.Content({}, [innerBtn])]);
          });

          const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
          triggerEl.dispatchEvent(new FocusEvent("focus"));
          vi.advanceTimersByTime(200);
          expect(root.querySelector("[data-part='Content']")).not.toBeNull();

          // Blur trigger with relatedTarget inside HoverCardContent -> stays open!
          triggerEl.dispatchEvent(new FocusEvent("blur", { relatedTarget: innerBtn }));
          vi.advanceTimersByTime(300);
          expect(root.querySelector("[data-part='Content']")).not.toBeNull();

          // Blur trigger with relatedTarget outside -> closes after closeDelay
          triggerEl.dispatchEvent(new FocusEvent("blur", { relatedTarget: getDocument().body }));
          vi.advanceTimersByTime(200);
          expect(root.querySelector("[data-part='Content']")).toBeNull();
        } finally {
          vi.useRealTimers();
        }
      });

      it("dismisses on Escape keydown", () => {
        const root = setup(() =>
          HoverCard({
            id: "esc-hc",
            defaultOpen: true,
            trigger: "@seidr",
            content: "Card Content",
          }),
        );

        expect(root.querySelector("[data-part='Content']")).not.toBeNull();
        getDocument().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        expect(root.querySelector("[data-part='Content']")).toBeNull();
      });

      it("supports portaling hover card content via portalTarget", () => {
        vi.useFakeTimers();
        const portalHost = getDocument().createElement("div");
        getDocument().body.appendChild(portalHost);

        try {
          const root = setup(() =>
            HoverCard({
              id: "portal-hc",
              openDelay: 100,
              portalTarget: portalHost,
              trigger: "@seidr",
              content: "Portaled HoverCard Preview",
            }),
          );

          const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
          triggerEl.dispatchEvent(new PointerEvent("pointerenter", { bubbles: true, pointerType: "mouse" }));
          vi.advanceTimersByTime(100);

          expect(root.querySelector("[data-part='Content']")).toBeNull();
          expect(portalHost.querySelector("[data-part='Content']")).not.toBeNull();
          expect(portalHost.querySelector("[data-part='Content']")?.textContent).toContain(
            "Portaled HoverCard Preview",
          );
        } finally {
          portalHost.remove();
          vi.useRealTimers();
        }
      });

      it("closes cleanly when keyboard focus leaves HoverCardContent via focusout", () => {
        vi.useFakeTimers();
        try {
          let innerBtn1!: HTMLButtonElement;
          let innerBtn2!: HTMLButtonElement;
          const outsideBtn = getDocument().createElement("button");
          outsideBtn.textContent = "Outside";
          getDocument().body.appendChild(outsideBtn);

          try {
            const root = setup(() => {
              const hc = createHoverCard({
                id: "focusout-content-hc",
                openDelay: 100,
                closeDelay: 150,
              });
              innerBtn1 = getDocument().createElement("button");
              innerBtn1.textContent = "Follow";
              innerBtn2 = getDocument().createElement("button");
              innerBtn2.textContent = "Message";

              return hc.Root({}, [hc.Trigger({ href: "#profile" }, "@seidr"), hc.Content({}, [innerBtn1, innerBtn2])]);
            });

            const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
            triggerEl.dispatchEvent(new FocusEvent("focus"));
            vi.advanceTimersByTime(100);
            expect(root.querySelector("[data-part='Content']")).not.toBeNull();

            // Tab from trigger into innerBtn1 inside content -> stays open
            triggerEl.dispatchEvent(new FocusEvent("blur", { relatedTarget: innerBtn1 }));
            innerBtn1.dispatchEvent(new FocusEvent("focusin", { bubbles: true, relatedTarget: triggerEl }));
            vi.advanceTimersByTime(200);
            expect(root.querySelector("[data-part='Content']")).not.toBeNull();

            // Tab from innerBtn1 to innerBtn2 inside content -> stays open
            innerBtn1.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: innerBtn2 }));
            innerBtn2.dispatchEvent(new FocusEvent("focusin", { bubbles: true, relatedTarget: innerBtn1 }));
            vi.advanceTimersByTime(200);
            expect(root.querySelector("[data-part='Content']")).not.toBeNull();

            // Shift+Tab from innerBtn2 back to trigger -> stays open
            innerBtn2.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: triggerEl }));
            vi.advanceTimersByTime(200);
            expect(root.querySelector("[data-part='Content']")).not.toBeNull();

            // Tab from innerBtn2 to outside element -> closes after closeDelay
            innerBtn2.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: outsideBtn }));
            vi.advanceTimersByTime(100);
            expect(root.querySelector("[data-part='Content']")).not.toBeNull();

            vi.advanceTimersByTime(50);
            expect(root.querySelector("[data-part='Content']")).toBeNull();
          } finally {
            outsideBtn.remove();
          }
        } finally {
          vi.useRealTimers();
        }
      });

      it("supports controlled open state without desync (writable Value and read-only DerivedValue)", () => {
        vi.useFakeTimers();
        try {
          // 1. Read-only DerivedValue controlled open
          const source = createValue(false);
          const derivedOpen = source.as((v) => v);
          const onOpenChange = vi.fn();

          const root = setup(() =>
            HoverCard({
              id: "controlled-derived-hc",
              open: derivedOpen,
              onOpenChange,
              openDelay: 100,
              closeDelay: 100,
              trigger: "@seidr",
              content: "Controlled Preview",
            }),
          );

          const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
          expect(root.querySelector("[data-part='Content']")).toBeNull();

          // Hover triggers onOpenChange(true) without mutating internal state (no desync)
          triggerEl.dispatchEvent(new PointerEvent("pointerenter", { bubbles: true, pointerType: "mouse" }));
          vi.advanceTimersByTime(100);
          expect(onOpenChange).toHaveBeenCalledWith(true);
          expect(root.querySelector("[data-part='Content']")).toBeNull();

          // Parent approves by updating source -> opens
          source(true);
          expect(root.querySelector("[data-part='Content']")).not.toBeNull();

          // Escape requests close via onOpenChange(false) without desyncing
          getDocument().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
          expect(onOpenChange).toHaveBeenCalledWith(false);
          expect(root.querySelector("[data-part='Content']")).not.toBeNull();

          // Parent approves close -> unmounts
          source(false);
          expect(root.querySelector("[data-part='Content']")).toBeNull();

          // 2. Writable Value controlled open
          unmount?.();
          const writableOpen = createValue(false);
          const onWritableChange = vi.fn();
          const writableRoot = setup(() =>
            HoverCard({
              id: "controlled-writable-hc",
              open: writableOpen,
              onOpenChange: onWritableChange,
              openDelay: 50,
              closeDelay: 50,
              trigger: "@writable",
              content: "Writable Controlled Preview",
            }),
          );

          const writableTrigger = writableRoot.querySelector("[data-part='Trigger']") as HTMLElement;
          writableTrigger.dispatchEvent(new PointerEvent("pointerenter", { bubbles: true, pointerType: "mouse" }));
          vi.advanceTimersByTime(50);
          expect(writableOpen()).toBe(true);
          expect(onWritableChange).toHaveBeenCalledWith(true);
          expect(writableRoot.querySelector("[data-part='Content']")).not.toBeNull();

          writableOpen(false);
          expect(writableRoot.querySelector("[data-part='Content']")).toBeNull();
        } finally {
          vi.useRealTimers();
        }
      });

      it("merges user style with transform-origin CSS variable via mergeStyleProps", () => {
        const root = setup(() =>
          HoverCard({
            id: "style-hc",
            defaultOpen: true,
            trigger: "@seidr",
            content: "Styled Content",
            contentProps: {
              style: { zIndex: "2000", backgroundColor: "rgb(10, 20, 30)" },
            },
          }),
        );

        const contentEl = root.querySelector("[data-part='Content']") as HTMLElement;
        expect(contentEl).not.toBeNull();
        expect(contentEl.style.position).toBe("relative");
        expect(contentEl.style.zIndex).toBe("2000");
        expect(contentEl.style.backgroundColor).toBe("rgb(10, 20, 30)");
        expect(contentEl.style.getPropertyValue("--seidr-hovercard-content-transform-origin")).toBe(
          "var(--seidr-popper-content-transform-origin)",
        );
      });

      it("supports Tier 2 Option A Portal without mutating portalTarget and Tier 1 portal: false", () => {
        vi.useFakeTimers();
        const portalHost = getDocument().createElement("div");
        getDocument().body.appendChild(portalHost);

        try {
          let portalTargetRef: HTMLElement | undefined;
          const root = setup(() => {
            const hc = createHoverCard({
              id: "tier2-portal-hc",
              openDelay: 50,
              portalTarget: portalHost,
            });
            const el = hc.Root({}, [
              hc.Trigger({ href: "#portaled" }, "Portaled Tier 2"),
              hc.Portal({}, hc.Content({}, "Tier 2 Portaled Body")),
            ]);
            portalTargetRef = hc.portalTarget;
            return el;
          });

          // portalTarget must never be mutated to undefined
          expect(portalTargetRef).toBe(portalHost);
          expect(portalHost.querySelector("[data-part='Content']")).toBeNull();

          const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
          triggerEl.dispatchEvent(new PointerEvent("pointerenter", { bubbles: true, pointerType: "mouse" }));
          vi.advanceTimersByTime(50);

          expect(root.querySelector("[data-part='Content']")).toBeNull();
          expect(portalHost.querySelector("[data-part='Content']")?.textContent).toContain("Tier 2 Portaled Body");

          // Escape closes and removes from portalHost
          getDocument().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
          expect(portalHost.querySelector("[data-part='Content']")).toBeNull();

          // Tier 1 with portal: false renders inline even when portalTarget is provided
          unmount?.();
          const inlineRoot = setup(() =>
            HoverCard({
              id: "inline-hc",
              defaultOpen: true,
              portal: false,
              portalTarget: portalHost,
              trigger: "Inline",
              children: "Inline Content via children prop",
            }),
          );
          expect(inlineRoot.querySelector("[data-part='Content']")?.textContent).toContain(
            "Inline Content via children prop",
          );
          expect(portalHost.querySelector("[data-part='Content']")).toBeNull();
        } finally {
          portalHost.remove();
          vi.useRealTimers();
        }
      });

      it("supports reactive forceMount, user ref forwarding with cleanup, and camelCase ARIA props", () => {
        const forceMount = createValue(false);
        const disabled = createValue(false);
        const triggerRef = createRef<HTMLAnchorElement>();
        const contentRef = createRef<HTMLDivElement>();

        const root = setup(() =>
          HoverCard({
            id: "reactive-hc",
            forceMount,
            disabled,
            href: "https://example.com",
            trigger: "@seidr",
            content: "Force-mounted preview",
            triggerProps: {
              ref: triggerRef,
              ariaLabel: "Open Seidr profile preview",
            },
            contentProps: {
              ref: contentRef,
              ariaLabel: "Seidr profile details",
            },
          }),
        );

        const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLAnchorElement;
        expect(triggerRef()).toBe(triggerEl);
        expect(triggerEl.getAttribute("aria-label")).toBe("Open Seidr profile preview");
        expect(root.querySelector("[data-part='Content']")).toBeNull();
        expect(contentRef()).toBeNull();

        // Reactive forceMount -> mounts content while still closed
        forceMount(true);
        const contentEl = root.querySelector("[data-part='Content']") as HTMLDivElement;
        expect(contentEl).not.toBeNull();
        expect(contentRef()).toBe(contentEl);
        expect(contentEl.hasAttribute("data-closed")).toBe(true);
        expect(contentEl.getAttribute("aria-label")).toBe("Seidr profile details");

        // Reactive disabled toggles aria-disabled, data-disabled, and href
        disabled(true);
        expect(triggerEl.getAttribute("aria-disabled")).toBe("true");
        expect(triggerEl.hasAttribute("data-disabled")).toBe(true);
        expect(triggerEl.getAttribute("href")).toBeNull();

        // Reactive forceMount false -> unmounts content and clears contentRef
        forceMount(false);
        expect(root.querySelector("[data-part='Content']")).toBeNull();
        expect(contentRef()).toBeNull();

        // Unmounting clears triggerRef
        unmount?.();
        unmount = undefined;
        expect(triggerRef()).toBeNull();
      });

      it("has no accessibility violations (axe)", async () => {
        const root = setup(() =>
          HoverCard({
            id: "axe-hc",
            defaultOpen: true,
            href: "https://example.com",
            trigger: "Accessible Link",
            content: "Preview details for link",
          }),
        );

        const results = await axe(root);
        expect(results).toHaveNoViolations();
      });
    });
  }
});
