import { createComponent, createRef, createValue, mount, type SeidrChild } from "@fimbul-works/seidr";
import { describeDualMode } from "@fimbul-works/seidr/testing";
import { axe } from "vi-axe";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mockExitAnimation } from "../test-setup/exit-animation.js";
import * as PopoverExports from "./index.js";
import { createPopover, Popover } from "./index.js";

describeDualMode("Popover", ({ getDocument, isSSR }) => {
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
    getDocument().body.style.overflow = "";
    getDocument().body.style.paddingRight = "";
  });

  it("exports strictly Two-Tier public API without PopoverFactory leak", () => {
    expect("Popover" in PopoverExports).toBe(true);
    expect("createPopover" in PopoverExports).toBe(true);
    expect("PopoverFactory" in PopoverExports).toBe(false);
  });

  it("renders default structure, roles, and semantic data attributes (Tier 1)", () => {
    const root = setup(() =>
      Popover({
        id: "test-popover",
        defaultOpen: true,
        trigger: "Open Popover",
        title: "Popover Title",
        description: "Popover Description Text",
        content: "Interactive body content",
        closeButton: true,
        showArrow: true,
      }),
    );

    const rootEl = root.querySelector("[data-component='Popover'][data-part='Root']") as HTMLElement;
    expect(rootEl).not.toBeNull();
    expect(rootEl.getAttribute("id")).toBe("test-popover");
    expect(rootEl.hasAttribute("data-expanded")).toBe(true);

    const triggerEl = root.querySelector("[data-component='Popover'][data-part='Trigger']") as HTMLElement;
    expect(triggerEl).not.toBeNull();
    expect(triggerEl.tagName).toBe("BUTTON");
    expect(triggerEl.getAttribute("type")).toBe("button");
    expect(triggerEl.getAttribute("aria-haspopup")).toBe("dialog");
    expect(triggerEl.getAttribute("aria-expanded")).toBe("true");
    expect(triggerEl.getAttribute("aria-controls")).toBe("test-popover-content");

    const contentEl = root.querySelector("[data-component='Popover'][data-part='Content']") as HTMLElement;
    expect(contentEl).not.toBeNull();
    expect(contentEl.getAttribute("role")).toBe("dialog");
    expect(contentEl.getAttribute("id")).toBe("test-popover-content");
    expect(String(contentEl.getAttribute("tabindex"))).toBe("-1");
    expect(contentEl.hasAttribute("aria-modal")).toBe(false);
    expect(contentEl.getAttribute("aria-labelledby")).toBe("test-popover-title");
    expect(contentEl.getAttribute("aria-describedby")).toBe("test-popover-description");

    const titleEl = root.querySelector("[data-component='Popover'][data-part='Title']") as HTMLElement;
    expect(titleEl).not.toBeNull();
    expect(titleEl.tagName).toBe("H2");
    expect(titleEl.getAttribute("id")).toBe("test-popover-title");
    expect(titleEl.textContent).toBe("Popover Title");

    const descEl = root.querySelector("[data-component='Popover'][data-part='Description']") as HTMLElement;
    expect(descEl).not.toBeNull();
    expect(descEl.tagName).toBe("P");
    expect(descEl.getAttribute("id")).toBe("test-popover-description");
    expect(descEl.textContent).toBe("Popover Description Text");

    const closeBtnEl = root.querySelector("[data-component='Popover'][data-part='CloseButton']") as HTMLElement;
    expect(closeBtnEl).not.toBeNull();
    expect(closeBtnEl.tagName).toBe("BUTTON");
    expect(closeBtnEl.getAttribute("aria-label")).toBe("Dismiss");

    const arrowEl = root.querySelector("[data-component='Popover'][data-part='Arrow']") as HTMLElement;
    expect(arrowEl).not.toBeNull();
  });

  it("omits dangling aria-labelledby and aria-describedby when Title and Description are absent", () => {
    const root = setup(() =>
      Popover({
        id: "minimal-popover",
        defaultOpen: true,
        trigger: "Open",
        children: "Body via props.children",
      }),
    );

    const contentEl = root.querySelector("[data-part='Content']") as HTMLElement;
    expect(contentEl).not.toBeNull();
    expect(contentEl.textContent).toContain("Body via props.children");
    expect(contentEl.hasAttribute("aria-labelledby")).toBe(false);
    expect(contentEl.hasAttribute("aria-describedby")).toBe(false);
  });

  it("wires anchorProps in Tier-1 Popover with and without explicit anchor slot", () => {
    const rootWithSlot = setup(() =>
      Popover({
        id: "anchor-slot-popover",
        anchor: "Explicit Anchor",
        anchorProps: { id: "explicit-anchor-id" },
        trigger: "Trigger",
        content: "Body",
      }),
    );

    const explicitAnchor = rootWithSlot.querySelector("#explicit-anchor-id") as HTMLElement;
    expect(explicitAnchor).not.toBeNull();
    expect(explicitAnchor.getAttribute("data-part")).toBe("Anchor");
    expect(explicitAnchor.textContent).toBe("Explicit Anchor");

    unmount?.();
    unmount = undefined;
    target?.remove();

    const rootWrappingTrigger = setup(() =>
      Popover({
        id: "anchor-wrap-popover",
        anchorProps: { id: "wrapping-anchor-id" },
        trigger: "Wrapped Trigger",
        content: "Body",
      }),
    );

    const wrappingAnchor = rootWrappingTrigger.querySelector("#wrapping-anchor-id") as HTMLElement;
    expect(wrappingAnchor).not.toBeNull();
    expect(wrappingAnchor.getAttribute("data-part")).toBe("Anchor");
    expect(wrappingAnchor.querySelector("[data-part='Trigger']")?.textContent).toBe("Wrapped Trigger");
  });

  it("supports fine-grained composition via createPopover (Tier 2)", () => {
    const root = setup(() => {
      const pop = createPopover({ id: "tier2-popover", defaultOpen: true });
      return pop.Root({}, [
        pop.Trigger({}, "Custom Trigger"),
        pop.Content({}, [
          pop.Title({}, "Custom Title"),
          pop.Description({}, "Custom Description"),
          "Body Text",
          pop.CloseButton({}, "Close"),
          pop.Arrow(),
        ]),
      ]);
    });

    const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
    const contentEl = root.querySelector("[data-part='Content']") as HTMLElement;
    const titleEl = root.querySelector("[data-part='Title']") as HTMLElement;
    const descEl = root.querySelector("[data-part='Description']") as HTMLElement;
    const closeBtnEl = root.querySelector("[data-part='CloseButton']") as HTMLElement;
    const arrowEl = root.querySelector("[data-part='Arrow']") as HTMLElement;

    expect(triggerEl).not.toBeNull();
    expect(contentEl).not.toBeNull();
    expect(titleEl).not.toBeNull();
    expect(descEl).not.toBeNull();
    expect(closeBtnEl).not.toBeNull();
    expect(arrowEl).not.toBeNull();
    expect(contentEl.textContent).toContain("Body Text");
  });

  it("syncs custom contentId with Trigger aria-controls only when open", () => {
    const root = setup(() =>
      Popover({
        id: "custom-cid-popover",
        defaultOpen: true,
        trigger: "Trigger",
        content: "Body",
        contentProps: { id: "my-custom-content-id" },
      }),
    );

    const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
    const contentEl = root.querySelector("[data-part='Content']") as HTMLElement;
    expect(contentEl.getAttribute("id")).toBe("my-custom-content-id");
    expect(triggerEl.getAttribute("aria-controls")).toBe("my-custom-content-id");
  });

  it("merges user style object and string while preserving transform-origin CSS variable", () => {
    const root = setup(() =>
      Popover({
        id: "style-popover",
        defaultOpen: true,
        trigger: "Trigger",
        content: "Styled",
        contentProps: {
          style: { color: "rgb(255, 0, 0)" },
        },
      }),
    );

    const contentEl = root.querySelector("[data-part='Content']") as HTMLElement;
    expect(contentEl.style.color).toBe("rgb(255, 0, 0)");
    expect(contentEl.style.position).toBe("relative");
    expect(contentEl.style.getPropertyValue("--seidr-popover-content-transform-origin")).toBe(
      "var(--seidr-popper-content-transform-origin)",
    );
  });

  if (!isSSR) {
    describe("Browser Interactivity", () => {
      it("toggles open state when clicking the trigger and omits aria-controls when closed", () => {
        const root = setup(() =>
          Popover({
            id: "toggle-popover",
            trigger: "Toggle Me",
            content: "Pop Content",
          }),
        );

        const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
        expect(root.querySelector("[data-part='Content']")).toBeNull();
        expect(triggerEl.getAttribute("aria-expanded")).toBe("false");
        expect(triggerEl.hasAttribute("aria-controls")).toBe(false);

        // Click to open
        triggerEl.click();
        expect(root.querySelector("[data-part='Content']")).not.toBeNull();
        expect(triggerEl.getAttribute("aria-expanded")).toBe("true");
        expect(triggerEl.getAttribute("aria-controls")).toBe("toggle-popover-content");

        // Click to close
        triggerEl.click();
        expect(root.querySelector("[data-part='Content']")).toBeNull();
        expect(triggerEl.getAttribute("aria-expanded")).toBe("false");
        expect(triggerEl.hasAttribute("aria-controls")).toBe(false);
      });

      it("exits on the positioner and restores focus before removing the panel", async () => {
        const onCloseAutoFocus = vi.fn();
        const root = setup(() =>
          Popover({ trigger: "Open", content: "Body", isModal: true, contentProps: { onCloseAutoFocus } }),
        );
        const trigger = root.querySelector("button")!;
        trigger.click();
        const positioner = root.querySelector("[data-part='Positioner']")!;
        const content = positioner.querySelector<HTMLElement>("[role='dialog']")!;
        const finish = mockExitAnimation(positioner);
        content.focus();
        trigger.click();
        expect(positioner.matches("[inert][data-exiting]")).toBe(true);
        expect(trigger.getAttribute("aria-expanded")).toBe("false");
        expect(getDocument().activeElement).toBe(trigger);
        expect(onCloseAutoFocus).toHaveBeenCalledTimes(1);
        await finish();
        expect(positioner.isConnected).toBe(false);
        expect(onCloseAutoFocus).toHaveBeenCalledTimes(1);
      });

      it("does not unconditionally call preventDefault on trigger pointerdown", () => {
        const root = setup(() =>
          Popover({
            id: "pointerdown-popover",
            trigger: "Focusable Trigger",
            content: "Body",
          }),
        );

        const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
        const event = new PointerEvent("pointerdown", { bubbles: true, cancelable: true });
        triggerEl.dispatchEvent(event);
        expect(event.defaultPrevented).toBe(false);
      });

      it("emits aria-disabled on non-button disabled trigger and blocks toggle", () => {
        const disabledVal = createValue(true);
        const root = setup(() => {
          const pop = createPopover({ id: "non-btn-trigger" });
          return pop.Root({}, [
            pop.Trigger({ as: "div", disabled: disabledVal }, "Non-button Trigger"),
            pop.Content({}, "Content"),
          ]);
        });

        const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
        expect(triggerEl.tagName).toBe("DIV");
        expect(triggerEl.getAttribute("aria-disabled")).toBe("true");
        expect(triggerEl.hasAttribute("data-disabled")).toBe(true);

        triggerEl.click();
        expect(root.querySelector("[data-part='Content']")).toBeNull();

        disabledVal(false);
        expect(triggerEl.hasAttribute("aria-disabled")).toBe(false);
        expect(triggerEl.hasAttribute("data-disabled")).toBe(false);

        triggerEl.click();
        expect(root.querySelector("[data-part='Content']")).not.toBeNull();
      });

      it("handles controlled open state with writable Value and read-only DerivedValue without desync", () => {
        const onOpenChange = vi.fn();
        const backing = createValue(false);
        const derivedOpen = backing.as((v) => v);

        const root = setup(() =>
          Popover({
            id: "controlled-popover",
            open: derivedOpen,
            onOpenChange,
            trigger: "Controlled Trigger",
            content: "Controlled Body",
          }),
        );

        const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
        expect(root.querySelector("[data-part='Content']")).toBeNull();

        // Clicking requests open via onOpenChange without desyncing internal state
        triggerEl.click();
        expect(onOpenChange).toHaveBeenCalledWith(true);
        expect(root.querySelector("[data-part='Content']")).toBeNull();

        // Updating controlled source opens the popover
        backing(true);
        expect(root.querySelector("[data-part='Content']")).not.toBeNull();
        expect(triggerEl.getAttribute("aria-expanded")).toBe("true");

        // Clicking while open requests close
        triggerEl.click();
        expect(onOpenChange).toHaveBeenCalledWith(false);
        expect(root.querySelector("[data-part='Content']")).not.toBeNull();

        backing(false);
        expect(root.querySelector("[data-part='Content']")).toBeNull();
      });

      it("closes when pressing Escape key and restores focus to trigger", () => {
        const root = setup(() =>
          Popover({
            id: "esc-popover",
            defaultOpen: true,
            trigger: "Escape Popover",
            content: "Escapable Content",
          }),
        );

        const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
        expect(root.querySelector("[data-part='Content']")).not.toBeNull();

        getDocument().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        expect(root.querySelector("[data-part='Content']")).toBeNull();
        expect(getDocument().activeElement).toBe(triggerEl);
      });

      it("closes when clicking CloseButton", () => {
        const root = setup(() =>
          Popover({
            id: "close-btn-popover",
            defaultOpen: true,
            trigger: "Trigger",
            closeButton: true,
            content: "Has Close Button",
          }),
        );

        const closeBtn = root.querySelector("[data-part='CloseButton']") as HTMLElement;
        expect(closeBtn).not.toBeNull();

        closeBtn.click();
        expect(root.querySelector("[data-part='Content']")).toBeNull();
      });

      it("closes when clicking outside the popover content", async () => {
        const outsideTarget = getDocument().createElement("button");
        outsideTarget.textContent = "Outside Button";
        getDocument().body.appendChild(outsideTarget);

        try {
          const root = setup(() =>
            Popover({
              id: "outside-popover",
              defaultOpen: true,
              trigger: "Trigger",
              content: "Click Outside to Close",
            }),
          );

          expect(root.querySelector("[data-part='Content']")).not.toBeNull();

          // Wait for useInteractOutside pointerdown listener registration
          await new Promise((resolve) => setTimeout(resolve, 10));

          outsideTarget.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
          expect(root.querySelector("[data-part='Content']")).toBeNull();
        } finally {
          outsideTarget.remove();
        }
      });

      it("wires aria-modal, usePreventScroll, and useHideOutside reactively when modal changes", () => {
        const outsideSibling = getDocument().createElement("div");
        outsideSibling.id = "outside-sibling";
        outsideSibling.textContent = "Outside";
        getDocument().body.appendChild(outsideSibling);

        const isModal = createValue(false);
        try {
          const root = setup(() =>
            Popover({
              id: "modal-popover",
              defaultOpen: true,
              modal: isModal,
              trigger: "Trigger",
              content: "Modal Body",
            }),
          );

          const contentEl = root.querySelector("[data-part='Content']") as HTMLElement;
          expect(contentEl.hasAttribute("aria-modal")).toBe(false);
          expect(getDocument().body.style.overflow).not.toBe("hidden");
          expect(outsideSibling.getAttribute("aria-hidden")).toBeNull();

          // Flip modal to true reactively
          isModal(true);
          expect(contentEl.getAttribute("aria-modal")).toBe("true");
          expect(getDocument().body.style.overflow).toBe("hidden");
          expect(outsideSibling.getAttribute("aria-hidden")).toBe("true");

          // Flip modal back to false reactively
          isModal(false);
          expect(contentEl.hasAttribute("aria-modal")).toBe(false);
          expect(getDocument().body.style.overflow).toBe("");
          expect(outsideSibling.getAttribute("aria-hidden")).toBeNull();
        } finally {
          outsideSibling.remove();
        }
      });

      it("locks body scroll when preventScroll is explicitly enabled even in non-modal mode", () => {
        const root = setup(() =>
          Popover({
            id: "scroll-lock-popover",
            defaultOpen: true,
            modal: false,
            preventScroll: true,
            trigger: "Trigger",
            content: "Scroll Locked Body",
          }),
        );

        expect(getDocument().body.style.overflow).toBe("hidden");
        const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
        triggerEl.click();
        expect(root.querySelector("[data-part='Content']")).toBeNull();
        expect(getDocument().body.style.overflow).toBe("");
      });

      it("does not activate modal scroll lock while closed and unmounts on close", () => {
        const root = setup(() =>
          Popover({
            id: "modal-lifecycle-popover",
            modal: true,
            trigger: "Modal Trigger",
            content: "Modal Content",
          }),
        );

        const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
        expect(root.querySelector("[data-part='Content']")).toBeNull();
        expect(triggerEl.getAttribute("aria-expanded")).toBe("false");
        expect(getDocument().body.style.overflow).not.toBe("hidden");

        // Opening mounts content and activates scroll lock
        triggerEl.click();
        const contentEl = root.querySelector("[data-part='Content']") as HTMLElement;
        expect(contentEl).not.toBeNull();
        expect(contentEl.hasAttribute("data-expanded")).toBe(true);
        expect(getDocument().body.style.overflow).toBe("hidden");

        // Closing unmounts content and disables scroll lock
        triggerEl.click();
        expect(root.querySelector("[data-part='Content']")).toBeNull();
        expect(getDocument().body.style.overflow).toBe("");
      });

      it("forwards refs via composeRefs and clears them on unmount", () => {
        const triggerRef = createRef<HTMLButtonElement>();
        const anchorRef = createRef<HTMLDivElement>();
        const contentRef = createRef<HTMLDivElement>();

        const root = setup(() => {
          const pop = createPopover({ id: "ref-popover", defaultOpen: true });
          return pop.Root({}, [
            pop.Anchor({ ref: anchorRef }, "Anchor"),
            pop.Trigger({ ref: triggerRef }, "Trigger"),
            pop.Content({ ref: contentRef }, "Content"),
          ]);
        });

        expect(triggerRef()).toBe(root.querySelector("[data-part='Trigger']"));
        expect(anchorRef()).toBe(root.querySelector("[data-part='Anchor']"));
        expect(contentRef()).toBe(root.querySelector("[data-part='Content']"));

        // Closing clears contentRef
        triggerRef()?.click();
        expect(contentRef()).toBeNull();

        // Unmounting clears triggerRef & anchorRef
        unmount?.();
        unmount = undefined;
        expect(triggerRef()).toBeNull();
        expect(anchorRef()).toBeNull();
      });

      it("supports custom Anchor positioning element", () => {
        const root = setup(() => {
          const pop = createPopover({ id: "anchor-popover", defaultOpen: true });
          return pop.Root({}, [
            pop.Anchor({ id: "custom-anchor" }, "Anchor Target"),
            pop.Trigger({}, "Trigger Button"),
            pop.Content({}, "Anchored Content"),
          ]);
        });

        const anchorEl = root.querySelector("#custom-anchor") as HTMLElement;
        const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
        const contentEl = root.querySelector("[data-part='Content']") as HTMLElement;

        expect(anchorEl).not.toBeNull();
        expect(triggerEl).not.toBeNull();
        expect(contentEl).not.toBeNull();
      });

      it("supports Option A portaling via portalTarget (Tier 1) and instance.Portal (Tier 2)", () => {
        const portalHost = getDocument().createElement("div");
        getDocument().body.appendChild(portalHost);

        try {
          const root = setup(() =>
            Popover({
              id: "portal-popover",
              defaultOpen: true,
              portalTarget: portalHost,
              trigger: "Portaled Trigger",
              content: "Portaled Popover Content",
            }),
          );

          expect(root.querySelector("[data-part='Content']")).toBeNull();
          expect(portalHost.querySelector("[data-part='Content']")).not.toBeNull();
          expect(portalHost.querySelector("[data-part='Content']")?.textContent).toContain("Portaled Popover Content");

          unmount?.();
          unmount = undefined;
          target?.remove();

          const tier2Root = setup(() => {
            const pop = createPopover({ id: "tier2-portal-popover", defaultOpen: true });
            return pop.Root({}, [
              pop.Trigger({}, "Tier 2 Trigger"),
              pop.Portal({ target: portalHost }, pop.Content({}, "Tier 2 Portaled Content")),
            ]);
          });

          expect(tier2Root.querySelector("[data-part='Content']")).toBeNull();
          expect(portalHost.querySelector("[data-part='Content']")?.textContent).toContain("Tier 2 Portaled Content");
        } finally {
          portalHost.remove();
        }
      });

      it("has no accessibility violations (axe)", async () => {
        const root = setup(() =>
          Popover({
            id: "axe-popover",
            defaultOpen: true,
            trigger: "Accessible Trigger",
            title: "Accessible Title",
            description: "Accessible Description",
            content: "Accessible Popover Body",
          }),
        );

        expect(await axe(root)).toHaveNoViolations();
      });
    });
  }
});
