import { createComponent, createValue, mount, type SeidrChild, unwrapValue } from "@fimbul-works/seidr";
import { $input } from "@fimbul-works/seidr/html";
import { describeDualMode } from "@fimbul-works/seidr/testing";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import * as DrawerExports from "./index.js";
import { createDrawer, Drawer, type DrawerDirection } from "./index.js";

describeDualMode("Drawer", ({ getDocument, isSSR }) => {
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

  const makePointerEvent = (
    type: string,
    coords: { clientX?: number; clientY?: number; pointerId?: number; button?: number; pointerType?: string } = {},
  ) =>
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      button: coords.button ?? 0,
      pointerId: coords.pointerId ?? 1,
      pointerType: coords.pointerType ?? "mouse",
      clientX: coords.clientX ?? 0,
      clientY: coords.clientY ?? 0,
    });

  it("exports strictly Two-Tier public API without internal factory leaks", () => {
    expect("Drawer" in DrawerExports).toBe(true);
    expect("createDrawer" in DrawerExports).toBe(true);
    expect("DrawerFactory" in DrawerExports).toBe(false);
  });

  it("renders default structure, roles, and semantic data attributes (Tier 1)", () => {
    const root = setup(() =>
      Drawer({
        id: "test-drawer",
        defaultOpen: true,
        portal: false,
        trigger: "Open Drawer",
        title: "Navigation",
        description: "Quick drawer description.",
        footer: "Footer Actions",
        renderContent: () => "Drawer Body",
      }),
    );

    const rootEl = root.querySelector("[data-component='Drawer'][data-part='Root']") as HTMLElement;
    const triggerEl = root.querySelector("[data-component='Drawer'][data-part='Trigger']") as HTMLElement;
    const overlayEl = root.querySelector("[data-component='Drawer'][data-part='Overlay']") as HTMLElement;
    const contentEl = root.querySelector("[data-component='Drawer'][data-part='Content']") as HTMLElement;
    const handleEl = contentEl.querySelector("[data-component='Drawer'][data-part='Handle']") as HTMLElement;
    const headerEl = contentEl.querySelector("[data-component='Drawer'][data-part='Header']") as HTMLElement;
    const titleEl = contentEl.querySelector("[data-component='Drawer'][data-part='Title']") as HTMLElement;
    const descEl = contentEl.querySelector("[data-component='Drawer'][data-part='Description']") as HTMLElement;
    const footerEl = contentEl.querySelector("[data-component='Drawer'][data-part='Footer']") as HTMLElement;
    const closeBtn = contentEl.querySelector("[data-component='Drawer'][data-part='CloseButton']") as HTMLElement;

    expect(rootEl.getAttribute("data-direction")).toBe("bottom");
    expect(triggerEl.getAttribute("aria-haspopup")).toBe("dialog");
    expect(triggerEl.getAttribute("aria-expanded")).toBe("true");
    expect(triggerEl.getAttribute("aria-controls")).toBe("test-drawer-content");
    expect(overlayEl.getAttribute("aria-hidden")).toBe("true");
    expect(overlayEl.getAttribute("data-direction")).toBe("bottom");
    expect(contentEl.getAttribute("role")).toBe("dialog");
    expect(contentEl.getAttribute("aria-modal")).toBe("true");
    expect(contentEl.getAttribute("aria-labelledby")).toBe("test-drawer-title");
    expect(contentEl.getAttribute("aria-describedby")).toBe("test-drawer-description");
    expect(contentEl.getAttribute("data-direction")).toBe("bottom");
    expect(handleEl.getAttribute("aria-hidden")).toBe("true");
    expect(headerEl).not.toBeNull();
    expect(titleEl.textContent).toBe("Navigation");
    expect(descEl.textContent).toBe("Quick drawer description.");
    expect(footerEl.textContent).toBe("Footer Actions");
    expect(closeBtn.getAttribute("aria-label")).toBe("Close");
  });

  it("supports all four directions and reactive Value<DrawerDirection> updates", () => {
    for (const dir of ["top", "right", "bottom", "left"] as const) {
      const r = setup(() =>
        Drawer({
          id: `dir-${dir}`,
          defaultOpen: true,
          portal: false,
          direction: dir,
          trigger: "Open",
          title: `Direction ${dir}`,
          renderContent: () => "Body",
        }),
      );
      const contentEl = r.querySelector("[data-component='Drawer'][data-part='Content']") as HTMLElement;
      expect(contentEl.getAttribute("data-direction")).toBe(dir);
      unmount?.();
      target?.remove();
    }

    let direction!: ReturnType<typeof createValue<DrawerDirection>>;
    const root = setup(() => {
      direction = createValue<DrawerDirection>("left");
      return Drawer({
        id: "reactive-dir",
        defaultOpen: true,
        portal: false,
        direction,
        trigger: "Open",
        title: "Reactive Direction",
        renderContent: () => "Body",
      });
    });

    const rootEl = root.querySelector("[data-part='Root']") as HTMLElement;
    const overlayEl = root.querySelector("[data-part='Overlay']") as HTMLElement;
    const contentEl = root.querySelector("[data-part='Content']") as HTMLElement;

    expect(rootEl.getAttribute("data-direction")).toBe("left");
    expect(overlayEl.getAttribute("data-direction")).toBe("left");
    expect(contentEl.getAttribute("data-direction")).toBe("left");

    direction("right");
    expect(rootEl.getAttribute("data-direction")).toBe("right");
    expect(overlayEl.getAttribute("data-direction")).toBe("right");
    expect(contentEl.getAttribute("data-direction")).toBe("right");

    direction("top");
    expect(contentEl.getAttribute("data-direction")).toBe("top");
  });

  if (!isSSR) {
    describe("Browser Interactions", () => {
      it("dismisses on Escape key unless preventDefault() is called first", () => {
        let blockEscape = true;

        setup(() =>
          Drawer({
            id: "esc-drawer",
            defaultOpen: true,
            trigger: "Open",
            title: "Escape Test",
            renderContent: () =>
              $input({
                id: "esc-guarded-input",
                onkeydown: (e: KeyboardEvent) => {
                  if (blockEscape && e.key === "Escape") {
                    e.preventDefault();
                  }
                },
              }),
          }),
        );

        const doc = getDocument();
        const input = doc.querySelector("#esc-guarded-input") as HTMLInputElement;
        expect(input).not.toBeNull();

        // Inner input listener calls preventDefault() -> Drawer stays open
        input.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
        expect(doc.querySelector("[data-component='Drawer'][data-part='Content']")).not.toBeNull();

        // Unprevented Escape -> closes Drawer
        blockEscape = false;
        input.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
        expect(doc.querySelector("[data-component='Drawer'][data-part='Content']")).toBeNull();
      });

      it("respects closeOnEscapeKeyDown=false and onEscapeKeyDown.preventDefault()", () => {
        const onEscape = vi.fn((e: KeyboardEvent) => e.preventDefault());
        let closeOnEscape!: ReturnType<typeof createValue<boolean>>;

        setup(() => {
          closeOnEscape = createValue(false);
          return Drawer({
            id: "esc-opt-drawer",
            defaultOpen: true,
            closeOnEscapeKeyDown: closeOnEscape,
            trigger: "Open",
            contentProps: { onEscapeKeyDown: onEscape },
            renderContent: () => "Body",
          });
        });

        const doc = getDocument();
        doc.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
        expect(onEscape).toHaveBeenCalledTimes(1);
        expect(doc.querySelector("[data-part='Content']")).not.toBeNull();

        // Even with closeOnEscapeKeyDown=true, onEscapeKeyDown calling preventDefault() keeps it open
        closeOnEscape(true);
        doc.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
        expect(doc.querySelector("[data-part='Content']")).not.toBeNull();

        // Allowing default closes it
        onEscape.mockImplementationOnce(() => {});
        doc.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
        expect(doc.querySelector("[data-part='Content']")).toBeNull();
      });

      it("dismisses on Overlay click when closeOnOutsideClick=true and respects preventDefault", async () => {
        const onInteractOutside = vi.fn((e: Event) => e.preventDefault());

        setup(() =>
          Drawer({
            id: "overlay-click-drawer",
            defaultOpen: true,
            trigger: "Open",
            contentProps: { onInteractOutside },
            renderContent: () => "Body",
          }),
        );

        const doc = getDocument();
        const overlay = doc.querySelector("[data-component='Drawer'][data-part='Overlay']") as HTMLElement;

        await new Promise((resolve) => setTimeout(resolve, 10));

        // Prevented by user onInteractOutside -> stays open
        overlay.dispatchEvent(makePointerEvent("pointerdown", { clientX: 20, clientY: 20 }));
        overlay.dispatchEvent(makePointerEvent("pointerup", { clientX: 20, clientY: 20 }));
        expect(doc.querySelector("[data-part='Content']")).not.toBeNull();

        // Unprevented tap on overlay -> closes
        onInteractOutside.mockImplementationOnce(() => {});
        overlay.dispatchEvent(makePointerEvent("pointerdown", { clientX: 20, clientY: 20 }));
        overlay.dispatchEvent(makePointerEvent("pointerup", { clientX: 20, clientY: 20 }));
        expect(doc.querySelector("[data-part='Content']")).toBeNull();
      });

      it.each([
        {
          direction: "bottom" as const,
          start: { x: 100, y: 100 },
          end: { x: 100, y: 260 },
          axisVar: "--drawer-swipe-y",
          sign: 1,
        },
        {
          direction: "top" as const,
          start: { x: 100, y: 260 },
          end: { x: 100, y: 100 },
          axisVar: "--drawer-swipe-y",
          sign: -1,
        },
        {
          direction: "left" as const,
          start: { x: 260, y: 100 },
          end: { x: 100, y: 100 },
          axisVar: "--drawer-swipe-x",
          sign: -1,
        },
        {
          direction: "right" as const,
          start: { x: 100, y: 100 },
          end: { x: 260, y: 100 },
          axisVar: "--drawer-swipe-x",
          sign: 1,
        },
      ])(
        "swipes away on Overlay toward origin edge for direction=$direction",
        async ({ direction, start, end, axisVar, sign }) => {
          const onSwipeEnd = vi.fn();

          setup(() =>
            Drawer({
              id: `swipe-${direction}`,
              defaultOpen: true,
              direction,
              swipeThreshold: 0.35,
              onSwipeEnd,
              trigger: "Open",
              renderContent: () => "Body",
            }),
          );

          const doc = getDocument();
          const overlay = doc.querySelector("[data-component='Drawer'][data-part='Overlay']") as HTMLElement;
          const content = doc.querySelector("[data-component='Drawer'][data-part='Content']") as HTMLElement;

          await new Promise((resolve) => setTimeout(resolve, 10));

          overlay.dispatchEvent(makePointerEvent("pointerdown", { clientX: start.x, clientY: start.y }));
          doc.dispatchEvent(makePointerEvent("pointermove", { clientX: end.x, clientY: end.y }));

          expect(content.getAttribute("data-swiping")).toBe("");
          expect(overlay.getAttribute("data-swiping")).toBe("");
          expect(content.style.getPropertyValue(axisVar)).toBe(`${sign * 160}px`);

          doc.dispatchEvent(makePointerEvent("pointerup", { clientX: end.x, clientY: end.y }));

          expect(onSwipeEnd).toHaveBeenCalledTimes(1);
          expect(onSwipeEnd.mock.calls[0][0]).toMatchObject({ dismissed: true, offset: 160, direction });
          expect(doc.querySelector("[data-component='Drawer'][data-part='Content']")).toBeNull();
        },
      );

      it("allows cancelling an Overlay swipe and bounces back without unmounting", async () => {
        const onSwipeEnd = vi.fn();
        let drawer!: ReturnType<typeof createDrawer>;

        setup(() => {
          drawer = createDrawer({
            id: "cancel-swipe",
            defaultOpen: true,
            direction: "bottom",
            swipeThreshold: 0.5,
            swipeVelocityThreshold: Number.POSITIVE_INFINITY,
            onSwipeEnd,
          });
          return drawer.Root({}, [
            drawer.Trigger({}, "Open"),
            drawer.Portal({}, [drawer.Overlay(), drawer.Content({}, [drawer.Title({}, "Title")])]),
          ]);
        });

        const doc = getDocument();
        const overlay = doc.querySelector("[data-component='Drawer'][data-part='Overlay']") as HTMLElement;
        const content = doc.querySelector("[data-component='Drawer'][data-part='Content']") as HTMLElement;

        await new Promise((resolve) => setTimeout(resolve, 10));

        // Drag 80px down (< 50% of 300px fallback) then release -> bounces back
        overlay.dispatchEvent(makePointerEvent("pointerdown", { clientX: 50, clientY: 100 }));
        doc.dispatchEvent(makePointerEvent("pointermove", { clientX: 50, clientY: 180 }));
        expect(drawer.isSwiping()).toBe(true);
        expect(content.style.getPropertyValue("--drawer-swipe-y")).toBe("80px");

        doc.dispatchEvent(makePointerEvent("pointerup", { clientX: 50, clientY: 180 }));

        expect(unwrapValue(drawer.isOpen)).toBe(true);
        expect(drawer.isSwiping()).toBe(false);
        expect(content.hasAttribute("data-swiping")).toBe(false);
        expect(content.style.getPropertyValue("--drawer-swipe-y")).toBe("0px");
        expect(content.style.getPropertyValue("--drawer-swipe-progress")).toBe("0");
        expect(onSwipeEnd).toHaveBeenCalledWith(expect.objectContaining({ dismissed: false, direction: "bottom" }));

        // Pointercancel mid-drag also cancels and resets cleanly
        overlay.dispatchEvent(makePointerEvent("pointerdown", { clientX: 50, clientY: 100 }));
        doc.dispatchEvent(makePointerEvent("pointermove", { clientX: 50, clientY: 220 }));
        expect(drawer.isSwiping()).toBe(true);

        doc.dispatchEvent(makePointerEvent("pointercancel", { clientX: 50, clientY: 220 }));
        expect(unwrapValue(drawer.isOpen)).toBe(true);
        expect(drawer.isSwiping()).toBe(false);
        expect(content.style.getPropertyValue("--drawer-swipe-y")).toBe("0px");

        // Dragging past threshold then pulling back before release cancels without unmounting
        overlay.dispatchEvent(makePointerEvent("pointerdown", { clientX: 50, clientY: 100 }));
        doc.dispatchEvent(makePointerEvent("pointermove", { clientX: 50, clientY: 280 }));
        expect(content.style.getPropertyValue("--drawer-swipe-y")).toBe("180px");
        doc.dispatchEvent(makePointerEvent("pointermove", { clientX: 50, clientY: 120 }));
        expect(content.style.getPropertyValue("--drawer-swipe-y")).toBe("20px");
        doc.dispatchEvent(makePointerEvent("pointerup", { clientX: 50, clientY: 120 }));
        expect(unwrapValue(drawer.isOpen)).toBe(true);
        expect(drawer.isSwiping()).toBe(false);
        expect(content.style.getPropertyValue("--drawer-swipe-y")).toBe("0px");
      });

      it("ignores opposite-direction swipes and never triggers swipe handling from Content", async () => {
        const onSwipeEnd = vi.fn();

        setup(() =>
          Drawer({
            id: "content-no-swipe",
            defaultOpen: true,
            direction: "bottom",
            onSwipeEnd,
            trigger: "Open",
            renderContent: () => "Inner Content",
          }),
        );

        const doc = getDocument();
        const overlay = doc.querySelector("[data-component='Drawer'][data-part='Overlay']") as HTMLElement;
        const content = doc.querySelector("[data-component='Drawer'][data-part='Content']") as HTMLElement;

        await new Promise((resolve) => setTimeout(resolve, 10));

        // Dragging inside Content does not trigger swipe or close
        content.dispatchEvent(makePointerEvent("pointerdown", { clientX: 50, clientY: 100 }));
        doc.dispatchEvent(makePointerEvent("pointermove", { clientX: 50, clientY: 260 }));
        expect(content.hasAttribute("data-swiping")).toBe(false);
        doc.dispatchEvent(makePointerEvent("pointerup", { clientX: 50, clientY: 260 }));
        expect(onSwipeEnd).not.toHaveBeenCalled();
        expect(doc.querySelector("[data-part='Content']")).not.toBeNull();

        // Dragging UP (opposite of bottom) on Overlay clamps to 0 and does not dismiss
        overlay.dispatchEvent(makePointerEvent("pointerdown", { clientX: 50, clientY: 260 }));
        doc.dispatchEvent(makePointerEvent("pointermove", { clientX: 50, clientY: 80 }));
        expect(content.style.getPropertyValue("--drawer-swipe-y")).toBe("0px");
        doc.dispatchEvent(makePointerEvent("pointerup", { clientX: 50, clientY: 80 }));
        expect(doc.querySelector("[data-part='Content']")).not.toBeNull();
        expect(onSwipeEnd).toHaveBeenCalledWith(expect.objectContaining({ dismissed: false, offset: 0 }));
      });

      it("supports closeOnSwipe=false while keeping outside click dismissal", async () => {
        const onSwipeEnd = vi.fn();

        setup(() =>
          Drawer({
            id: "no-swipe-drawer",
            defaultOpen: true,
            closeOnSwipe: false,
            onSwipeEnd,
            trigger: "Open",
            renderContent: () => "Body",
          }),
        );

        const doc = getDocument();
        const overlay = doc.querySelector("[data-component='Drawer'][data-part='Overlay']") as HTMLElement;

        await new Promise((resolve) => setTimeout(resolve, 10));

        overlay.dispatchEvent(makePointerEvent("pointerdown", { clientX: 50, clientY: 100 }));
        expect(onSwipeEnd).not.toHaveBeenCalled();
        expect(doc.querySelector("[data-part='Content']")).toBeNull();
      });

      it("supports Tier 2 CloseButton and restores focus to Trigger on dismissal", () => {
        const root = setup(() => {
          const drawer = createDrawer({ id: "tier2-drawer" });
          return drawer.Root({}, [
            drawer.Trigger({}, "Launch Drawer"),
            drawer.Portal({}, [
              drawer.Overlay(),
              drawer.Content({}, [
                drawer.Handle(),
                drawer.Header({}, [drawer.Title({}, "Settings"), drawer.Description({}, "Manage preferences")]),
                drawer.Footer({}, [drawer.CloseButton({}, "Done")]),
              ]),
            ]),
          ]);
        });

        const doc = getDocument();
        const trigger = root.querySelector("[data-part='Trigger']") as HTMLButtonElement;
        trigger.focus();
        trigger.click();

        const closeBtn = doc.querySelector("[data-component='Drawer'][data-part='CloseButton']") as HTMLButtonElement;
        expect(closeBtn).not.toBeNull();
        closeBtn.click();

        expect(doc.querySelector("[data-component='Drawer'][data-part='Content']")).toBeNull();
        expect(doc.activeElement).toBe(trigger);
      });

      it("passes vitest-axe accessibility audit when open", async () => {
        setup(() =>
          Drawer({
            id: "axe-drawer",
            defaultOpen: true,
            portal: false,
            trigger: "Open",
            title: "Accessible Drawer",
            description: "All required ARIA attributes are wired.",
            renderContent: () => "Drawer body content",
            footer: "Footer",
          }),
        );

        expect(await axe(target)).toHaveNoViolations();
      });

      it("preserves swipe release offset during async exit animation before unmounting", async () => {
        let drawer!: ReturnType<typeof createDrawer>;

        setup(() => {
          drawer = createDrawer({
            id: "async-exit-drawer",
            defaultOpen: true,
            direction: "bottom",
            swipeThreshold: 0.35,
          });
          return drawer.Root({}, [
            drawer.Trigger({}, "Open"),
            drawer.Portal({}, [drawer.Overlay(), drawer.Content({}, [drawer.Title({}, "Exiting Drawer")])]),
          ]);
        });

        const doc = getDocument();
        const overlay = doc.querySelector("[data-component='Drawer'][data-part='Overlay']") as HTMLElement;
        const content = doc.querySelector("[data-component='Drawer'][data-part='Content']") as HTMLElement;

        let resolveOverlayAnim!: () => void;
        let resolveContentAnim!: () => void;
        const overlayFinished = new Promise<Animation>((r) => {
          resolveOverlayAnim = () => r({} as Animation);
        });
        const contentFinished = new Promise<Animation>((r) => {
          resolveContentAnim = () => r({} as Animation);
        });
        const overlayCancel = vi.fn();
        const contentCancel = vi.fn();

        overlay.getAnimations = vi.fn(() => [
          { finished: overlayFinished, cancel: overlayCancel } as unknown as Animation,
        ]);
        content.getAnimations = vi.fn(() => [
          { finished: contentFinished, cancel: contentCancel } as unknown as Animation,
        ]);

        await new Promise((resolve) => setTimeout(resolve, 10));

        // Swipe 160px down and release -> dismisses, preserves release offset while animating out
        overlay.dispatchEvent(makePointerEvent("pointerdown", { clientX: 50, clientY: 100 }));
        doc.dispatchEvent(makePointerEvent("pointermove", { clientX: 50, clientY: 260 }));
        doc.dispatchEvent(makePointerEvent("pointerup", { clientX: 50, clientY: 260 }));

        expect(unwrapValue(drawer.isOpen)).toBe(false);
        expect(drawer.isSwiping()).toBe(false);
        expect(content.hasAttribute("data-swiping")).toBe(false);
        expect(overlay.hasAttribute("data-swiping")).toBe(false);
        expect(content.getAttribute("data-exiting")).toBe("");
        expect(overlay.getAttribute("data-exiting")).toBe("");
        expect(content.style.getPropertyValue("--drawer-swipe-y")).toBe("160px");
        expect(doc.querySelector("[data-component='Drawer'][data-part='Content']")).toBe(content);
        expect(doc.querySelector("[data-component='Drawer'][data-part='Overlay']")).toBe(overlay);

        resolveOverlayAnim();
        resolveContentAnim();
        await new Promise((resolve) => setTimeout(resolve, 0));

        expect(doc.querySelector("[data-component='Drawer'][data-part='Content']")).toBeNull();
        expect(doc.querySelector("[data-component='Drawer'][data-part='Overlay']")).toBeNull();
        expect(drawer.swipeOffset()).toEqual({ x: 0, y: 0 });
        expect(drawer.swipeProgress()).toBe(0);
      });

      it("aborts in-flight exit animation and resets swipe offset when reopened mid-exit", async () => {
        let drawer!: ReturnType<typeof createDrawer>;

        setup(() => {
          drawer = createDrawer({
            id: "reopen-mid-exit-drawer",
            defaultOpen: true,
            direction: "bottom",
            swipeThreshold: 0.35,
          });
          return drawer.Root({}, [
            drawer.Trigger({}, "Open"),
            drawer.Portal({}, [drawer.Overlay(), drawer.Content({}, [drawer.Title({}, "Reopen Drawer")])]),
          ]);
        });

        const doc = getDocument();
        const overlay = doc.querySelector("[data-component='Drawer'][data-part='Overlay']") as HTMLElement;
        const content = doc.querySelector("[data-component='Drawer'][data-part='Content']") as HTMLElement;

        const neverEnding = new Promise<Animation>(() => {});
        const overlayCancel = vi.fn();
        const contentCancel = vi.fn();
        overlay.getAnimations = vi.fn(() => [{ finished: neverEnding, cancel: overlayCancel } as unknown as Animation]);
        content.getAnimations = vi.fn(() => [{ finished: neverEnding, cancel: contentCancel } as unknown as Animation]);

        await new Promise((resolve) => setTimeout(resolve, 10));

        // Swipe to dismiss -> enters exiting state
        overlay.dispatchEvent(makePointerEvent("pointerdown", { clientX: 50, clientY: 100 }));
        doc.dispatchEvent(makePointerEvent("pointermove", { clientX: 50, clientY: 260 }));
        doc.dispatchEvent(makePointerEvent("pointerup", { clientX: 50, clientY: 260 }));

        expect(content.getAttribute("data-exiting")).toBe("");
        expect(content.style.getPropertyValue("--drawer-swipe-y")).toBe("160px");

        // Reopen mid-exit -> aborts old animations and mounts fresh content at 0px
        drawer.open();

        expect(overlayCancel).toHaveBeenCalledTimes(1);
        expect(contentCancel).toHaveBeenCalledTimes(1);

        const newContent = doc.querySelector("[data-component='Drawer'][data-part='Content']") as HTMLElement;
        expect(newContent).not.toBeNull();
        expect(newContent).not.toBe(content);
        expect(newContent.hasAttribute("data-exiting")).toBe(false);
        expect(newContent.style.getPropertyValue("--drawer-swipe-y")).toBe("0px");
        expect(drawer.swipeOffset()).toEqual({ x: 0, y: 0 });
      });
    });
  }
});
