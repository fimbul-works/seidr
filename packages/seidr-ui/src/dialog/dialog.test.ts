import { createComponent, createRef, createValue, mount, type SeidrChild } from "@fimbul-works/seidr";
import { $button } from "@fimbul-works/seidr/html";
import { describeDualMode } from "@fimbul-works/seidr/testing";
import { axe } from "vi-axe";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mockExitAnimation } from "../test-setup/exit-animation.js";
import * as DialogExports from "./index.js";
import { createDialog, Dialog } from "./index.js";

describeDualMode("Dialog", ({ getDocument, isSSR }) => {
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

  it("exports strictly Two-Tier public API without DialogFactory leak", () => {
    expect("Dialog" in DialogExports).toBe(true);
    expect("createDialog" in DialogExports).toBe(true);
    expect("DialogFactory" in DialogExports).toBe(false);
  });

  it("renders default structure, roles, and semantic data attributes (Tier 1)", () => {
    const root = setup(() =>
      Dialog({
        id: "test-dialog",
        defaultOpen: true,
        trigger: "Open Dialog",
        title: "Test Dialog Title",
        description: "Test Dialog Description",
        renderContent: () => "Dialog Content Body",
      }),
    );

    const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
    expect(triggerEl).not.toBeNull();
    expect(triggerEl.getAttribute("data-component")).toBe("Dialog");
    expect(triggerEl.getAttribute("aria-haspopup")).toBe("dialog");
    expect(triggerEl.getAttribute("aria-expanded")).toBe("true");

    if (isSSR) {
      // Option A client-only Portal skips portaled overlay/content on SSR
      expect(root.querySelector("[data-component='Dialog'][data-part='Content']")).toBeNull();
      expect(root.querySelector("[data-component='Dialog'][data-part='Overlay']")).toBeNull();
      return;
    }

    expect(triggerEl.getAttribute("aria-controls")).toBe("test-dialog-content");

    const contentEl = getDocument().querySelector("[data-component='Dialog'][data-part='Content']") as HTMLElement;
    expect(contentEl).not.toBeNull();
    expect(contentEl.getAttribute("role")).toBe("dialog");
    expect(contentEl.getAttribute("id")).toBe("test-dialog-content");
    expect(String(contentEl.getAttribute("tabindex"))).toBe("-1");
    expect(contentEl.getAttribute("aria-modal")).toBe("true");
    expect(contentEl.getAttribute("aria-labelledby")).toBe("test-dialog-title");
    expect(contentEl.getAttribute("aria-describedby")).toBe("test-dialog-description");

    const overlayEl = getDocument().querySelector("[data-component='Dialog'][data-part='Overlay']") as HTMLElement;
    expect(overlayEl).not.toBeNull();
    expect(overlayEl.getAttribute("aria-hidden")).toBe("true");

    expect(contentEl.parentElement).toBe(getDocument().body);
    expect(overlayEl.parentElement).toBe(getDocument().body);
    expect(root.contains(contentEl)).toBe(false);

    const titleEl = contentEl.querySelector("[data-part='Title']") as HTMLElement;
    expect(titleEl).not.toBeNull();
    expect(titleEl.getAttribute("id")).toBe("test-dialog-title");
    expect(titleEl.textContent).toBe("Test Dialog Title");

    const descEl = contentEl.querySelector("[data-part='Description']") as HTMLElement;
    expect(descEl).not.toBeNull();
    expect(descEl.getAttribute("id")).toBe("test-dialog-description");
    expect(descEl.textContent).toBe("Test Dialog Description");

    const closeBtn = contentEl.querySelector("[data-part='CloseButton']") as HTMLElement;
    expect(closeBtn).not.toBeNull();
    expect(closeBtn.getAttribute("aria-label")).toBe("Close");
  });

  it("renders inline inside root in both SSR and Browser when portal is false", () => {
    const root = setup(() =>
      Dialog({
        id: "inline-dialog",
        defaultOpen: true,
        portal: false,
        trigger: "Open Inline",
        title: "Inline Title",
        description: "Inline Description",
        renderContent: () => "Inline Body",
      }),
    );

    const contentEl = root.querySelector("[data-component='Dialog'][data-part='Content']") as HTMLElement;
    expect(contentEl).not.toBeNull();
    expect(contentEl.getAttribute("role")).toBe("dialog");
    expect(contentEl.getAttribute("aria-labelledby")).toBe("inline-dialog-title");
    expect(contentEl.getAttribute("aria-describedby")).toBe("inline-dialog-description");
    expect(root.contains(contentEl)).toBe(true);

    const overlayEl = root.querySelector("[data-component='Dialog'][data-part='Overlay']") as HTMLElement;
    expect(overlayEl).not.toBeNull();
    expect(root.contains(overlayEl)).toBe(true);
  });

  it("forwards rootProps and extra root attributes on Tier-1 Dialog", () => {
    const root = setup(() =>
      Dialog({
        id: "root-props-dialog",
        className: "custom-root-class",
        dataTestId: "dialog-root-test",
        rootProps: { dir: "rtl" },
        trigger: "Open",
        renderContent: () => "Body",
      }),
    );

    const rootEl = root.querySelector("[data-component='Dialog'][data-part='Root']") as HTMLElement;
    expect(rootEl).not.toBeNull();
    expect(rootEl.className).toBe("custom-root-class");
    expect(rootEl.getAttribute("data-test-id")).toBe("dialog-root-test");
    expect(rootEl.getAttribute("dir")).toBe("rtl");
  });

  it("supports fine-grained composition via createDialog (Tier 2)", () => {
    const root = setup(() => {
      const dlg = createDialog({ id: "fg-dialog", defaultOpen: true });
      return dlg.Root({}, [
        dlg.Trigger({ id: "custom-trigger" }, "Fine Grained Trigger"),
        dlg.Portal({}, [
          dlg.Overlay({ id: "custom-overlay" }),
          dlg.Content({ id: "custom-content" }, [
            dlg.Title({ id: "custom-title" }, "Fine Grained Title"),
            dlg.Description({ id: "custom-desc" }, "Fine Grained Description"),
            dlg.CloseButton({ id: "custom-close" }, "Close Me"),
          ]),
        ]),
      ]);
    });

    const triggerEl = root.querySelector("#custom-trigger") as HTMLElement;
    expect(triggerEl).not.toBeNull();

    if (isSSR) {
      expect(root.querySelector("#custom-content")).toBeNull();
      return;
    }

    expect(triggerEl.getAttribute("aria-controls")).toBe("custom-content");

    const contentEl = getDocument().querySelector("#custom-content") as HTMLElement;
    expect(contentEl).not.toBeNull();
    expect(contentEl.getAttribute("role")).toBe("dialog");
    expect(contentEl.getAttribute("aria-labelledby")).toBe("custom-title");
    expect(contentEl.getAttribute("aria-describedby")).toBe("custom-desc");
  });

  if (!isSSR) {
    describe("Browser Interactivity", () => {
      it("toggles open state when clicking the trigger and manages aria-controls", () => {
        const root = setup(() =>
          Dialog({
            id: "interactive-dialog",
            defaultOpen: false,
            trigger: "Open",
            title: "Interactive Title",
            renderContent: () => "Interactive Body",
          }),
        );

        const trigger = root.querySelector("[data-part='Trigger']") as HTMLButtonElement;
        expect(getDocument().querySelector("[data-component='Dialog'][data-part='Content']")).toBeNull();
        expect(trigger.getAttribute("aria-expanded")).toBe("false");
        expect(trigger.getAttribute("aria-controls")).toBeNull();

        trigger.click();
        expect(getDocument().querySelector("[data-component='Dialog'][data-part='Content']")).not.toBeNull();
        expect(trigger.getAttribute("aria-expanded")).toBe("true");
        expect(trigger.getAttribute("aria-controls")).toBe("interactive-dialog-content");

        trigger.click();
        expect(getDocument().querySelector("[data-component='Dialog'][data-part='Content']")).toBeNull();
        expect(trigger.getAttribute("aria-expanded")).toBe("false");
        expect(trigger.getAttribute("aria-controls")).toBeNull();
      });

      it("does not emit dangling aria-labelledby or aria-describedby when Title/Description are omitted", () => {
        setup(() =>
          Dialog({
            id: "no-title-dialog",
            defaultOpen: true,
            trigger: "Open",
            renderContent: () => "Body only",
            contentProps: { ariaLabel: "Labelled directly" },
          }),
        );

        const contentEl = getDocument().querySelector("[data-component='Dialog'][data-part='Content']") as HTMLElement;
        expect(contentEl).not.toBeNull();
        expect(contentEl.getAttribute("aria-label")).toBe("Labelled directly");
        expect(contentEl.getAttribute("aria-labelledby")).toBeNull();
        expect(contentEl.getAttribute("aria-describedby")).toBeNull();
      });

      it.each([true, false])(
        "releases focus and dismissal during reversible exits (defaultOpen=%s)",
        async (defaultOpen) => {
          const doc = getDocument();
          const inertOnOpen: boolean[] = [];
          const onOpenAutoFocus = (event: Event) => {
            inertOnOpen.push((event.target as HTMLElement).hasAttribute("inert"));
          };
          const onCloseAutoFocus = vi.fn();
          const onEscapeKeyDown = vi.fn();
          const root = setup(() =>
            Dialog({
              defaultOpen,
              trigger: "Open",
              title: "Test",
              contentProps: { onOpenAutoFocus, onCloseAutoFocus, onEscapeKeyDown },
            }),
          );
          const trigger = root.querySelector("button")!;
          if (!defaultOpen) trigger.click();
          const content = doc.querySelector<HTMLElement>("[role='dialog']")!;
          const overlay = doc.querySelector("[data-part='Overlay']")!;
          const finishContent = mockExitAnimation(content);
          const finishOverlay = mockExitAnimation(overlay);
          const pressEscape = () => doc.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
          content.focus();
          pressEscape();
          expect(content.matches("[inert][data-exiting]")).toBe(true);
          expect(overlay.matches("[inert][data-exiting]")).toBe(true);
          expect(trigger.getAttribute("aria-expanded")).toBe("false");
          expect(trigger.hasAttribute("aria-controls")).toBe(false);
          expect(trigger.closest("[aria-hidden='true']")).toBeNull();
          expect(doc.activeElement).toBe(trigger);
          pressEscape();
          expect(onEscapeKeyDown).toHaveBeenCalledTimes(1);
          expect(onCloseAutoFocus).toHaveBeenCalledTimes(1);

          await finishOverlay();
          expect(overlay.isConnected).toBe(false);
          expect(content.isConnected).toBe(true);
          trigger.click();
          expect(inertOnOpen).toEqual([false, false]);
          await finishContent();
          expect(doc.querySelector("[role='dialog']")).toBe(content);
          expect(content.matches("[inert], [data-exiting]")).toBe(false);
          expect(trigger.getAttribute("aria-expanded")).toBe("true");

          const finishAgain = mockExitAnimation(content);
          pressEscape();
          expect(onEscapeKeyDown).toHaveBeenCalledTimes(2);
          expect(onCloseAutoFocus).toHaveBeenCalledTimes(2);
          await finishAgain();
          expect(content.isConnected).toBe(false);
          expect(onCloseAutoFocus).toHaveBeenCalledTimes(2);
        },
      );

      it("closes when pressing Escape key and respects closeOnEscapeKeyDown and preventDefault", () => {
        const closeOnEscape = createValue(false);
        const onEscapeSpy = vi.fn();

        setup(() =>
          Dialog({
            id: "escape-dialog",
            defaultOpen: true,
            closeOnEscapeKeyDown: closeOnEscape,
            trigger: "Trigger",
            renderContent: () => "Content",
            contentProps: { onEscapeKeyDown: onEscapeSpy },
          }),
        );

        expect(getDocument().querySelector("[data-component='Dialog'][data-part='Content']")).not.toBeNull();

        // closeOnEscapeKeyDown is false -> callback runs, dialog stays open
        getDocument().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
        expect(onEscapeSpy).toHaveBeenCalledTimes(1);
        expect(getDocument().querySelector("[data-component='Dialog'][data-part='Content']")).not.toBeNull();

        // Prevent default onEscapeKeyDown -> stays open even when closeOnEscapeKeyDown is true
        closeOnEscape(true);
        onEscapeSpy.mockImplementationOnce((e: KeyboardEvent) => e.preventDefault());
        getDocument().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
        expect(getDocument().querySelector("[data-component='Dialog'][data-part='Content']")).not.toBeNull();

        // Unprevented Escape when closeOnEscapeKeyDown is true -> closes
        getDocument().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
        expect(getDocument().querySelector("[data-component='Dialog'][data-part='Content']")).toBeNull();
      });

      it("closes when clicking CloseButton", () => {
        setup(() =>
          Dialog({
            id: "close-dialog",
            defaultOpen: true,
            trigger: "Trigger",
            renderContent: () => "Content",
          }),
        );

        const closeBtn = getDocument().querySelector(
          "[data-component='Dialog'][data-part='CloseButton']",
        ) as HTMLButtonElement;
        expect(closeBtn).not.toBeNull();

        closeBtn.click();
        expect(getDocument().querySelector("[data-component='Dialog'][data-part='Content']")).toBeNull();
      });

      it("closes when clicking outside the dialog content", async () => {
        const outsideTarget = getDocument().createElement("button");
        outsideTarget.textContent = "Outside Button";
        getDocument().body.appendChild(outsideTarget);

        try {
          setup(() =>
            Dialog({
              id: "outside-dialog",
              defaultOpen: true,
              trigger: "Trigger",
              renderContent: () => "Click Outside to Close",
            }),
          );

          expect(getDocument().querySelector("[data-component='Dialog'][data-part='Content']")).not.toBeNull();

          // Wait for useInteractOutside pointerdown listener registration
          await new Promise((resolve) => setTimeout(resolve, 10));

          outsideTarget.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
          expect(getDocument().querySelector("[data-component='Dialog'][data-part='Content']")).toBeNull();
        } finally {
          outsideTarget.remove();
        }
      });

      it("portals once to custom portalTarget without double-portaling", () => {
        const portalHost = getDocument().createElement("div");
        getDocument().body.appendChild(portalHost);

        try {
          setup(() =>
            Dialog({
              id: "portal-target-dialog",
              defaultOpen: true,
              portalTarget: portalHost,
              trigger: "Open",
              renderContent: () => "Portaled Body",
            }),
          );

          const contents = getDocument().querySelectorAll("[data-component='Dialog'][data-part='Content']");
          expect(contents.length).toBe(1);
          expect(contents[0].parentElement).toBe(portalHost);
        } finally {
          portalHost.remove();
        }
      });

      it("handles controlled open with writable Value, read-only DerivedValue, and static boolean without desync", () => {
        // 1. Writable Value<boolean>
        const writableOpen = createValue(false);
        const onChangeWritable = vi.fn((next: boolean) => writableOpen(next));
        const root1 = setup(() =>
          Dialog({
            id: "controlled-writable",
            open: writableOpen,
            onOpenChange: onChangeWritable,
            trigger: "Open Writable",
            renderContent: () => "Writable Body",
          }),
        );

        const trigger1 = root1.querySelector("[data-part='Trigger']") as HTMLButtonElement;
        trigger1.click();
        expect(writableOpen()).toBe(true);
        expect(onChangeWritable).toHaveBeenCalledWith(true);
        expect(getDocument().querySelector("#controlled-writable-content")).not.toBeNull();

        writableOpen(false);
        expect(getDocument().querySelector("#controlled-writable-content")).toBeNull();
        unmount?.();
        target?.remove();

        // 2. Read-only DerivedValue<boolean>
        const source = createValue(false);
        const derivedOpen = source.as((v) => v);
        const onChangeDerived = vi.fn();
        const root2 = setup(() =>
          Dialog({
            id: "controlled-derived",
            open: derivedOpen,
            onOpenChange: onChangeDerived,
            trigger: "Open Derived",
            renderContent: () => "Derived Body",
          }),
        );

        const trigger2 = root2.querySelector("[data-part='Trigger']") as HTMLButtonElement;
        // Clicking requests open via onOpenChange, does NOT desync internal state while derivedOpen() is false
        trigger2.click();
        expect(onChangeDerived).toHaveBeenCalledWith(true);
        expect(getDocument().querySelector("#controlled-derived-content")).toBeNull();

        // Parent accepts and updates source -> opens cleanly
        source(true);
        expect(getDocument().querySelector("#controlled-derived-content")).not.toBeNull();
        unmount?.();
        target?.remove();

        // 3. Static boolean
        const onChangeStatic = vi.fn();
        const root3 = setup(() =>
          Dialog({
            id: "controlled-static",
            open: false,
            onOpenChange: onChangeStatic,
            trigger: "Open Static",
            renderContent: () => "Static Body",
          }),
        );

        const trigger3 = root3.querySelector("[data-part='Trigger']") as HTMLButtonElement;
        trigger3.click();
        expect(onChangeStatic).toHaveBeenCalledWith(true);
        expect(getDocument().querySelector("#controlled-static-content")).toBeNull();
      });

      it("manages focus scope, restores focus to trigger on close, and clears user refs", () => {
        const triggerRef = createRef<HTMLButtonElement>();
        const contentRef = createRef<HTMLDivElement>();

        setup(() =>
          Dialog({
            id: "focus-dialog",
            defaultOpen: false,
            trigger: "Open Focus Dialog",
            triggerProps: { ref: triggerRef },
            renderContent: () => "Focus Body",
            contentProps: { ref: contentRef },
          }),
        );

        const trigger = triggerRef()!;
        expect(trigger).not.toBeNull();
        expect(contentRef()).toBeNull();

        trigger.focus();
        trigger.click();

        const content = contentRef();
        expect(content).not.toBeNull();
        // Focus trap sentinels inserted when modal
        expect(content!.querySelectorAll("[data-focus-trap]").length).toBe(2);

        // Close via CloseButton -> restores focus to trigger and clears contentRef
        const closeBtn = content!.querySelector("[data-part='CloseButton']") as HTMLButtonElement;
        closeBtn.click();

        expect(contentRef()).toBeNull();
        expect(getDocument().activeElement).toBe(trigger);
      });

      it("reacts to dynamic isModal for aria-hidden outside hiding and focus trapping", () => {
        const outsideSibling = getDocument().createElement("div");
        outsideSibling.id = "outside-sibling";
        outsideSibling.textContent = "Background content";
        getDocument().body.appendChild(outsideSibling);

        try {
          const isModal = createValue(true);
          let dlgInstance!: ReturnType<typeof createDialog>;

          setup(() => {
            dlgInstance = createDialog({ id: "modal-reactive-dialog", defaultOpen: false, isModal });
            return dlgInstance.Root({}, [
              dlgInstance.Trigger({}, "Open"),
              dlgInstance.Portal({}, [dlgInstance.Overlay({}), dlgInstance.Content({}, "Body")]),
            ]);
          });

          expect(outsideSibling.getAttribute("aria-hidden")).toBeNull();

          dlgInstance.open();
          expect(outsideSibling.getAttribute("aria-hidden")).toBe("true");
          expect(dlgInstance.contentRef()?.querySelectorAll("[data-focus-trap]").length).toBe(2);

          // Toggle modal off while open -> unhides outside & detaches trap sentinels
          isModal(false);
          expect(outsideSibling.getAttribute("aria-hidden")).toBeNull();
          expect(dlgInstance.contentRef()?.querySelectorAll("[data-focus-trap]").length).toBe(0);

          // Toggle modal back on while open -> hides outside & reattaches trap sentinels
          isModal(true);
          expect(outsideSibling.getAttribute("aria-hidden")).toBe("true");
          expect(dlgInstance.contentRef()?.querySelectorAll("[data-focus-trap]").length).toBe(2);

          // Close -> unhides outside
          dlgInstance.close();
          expect(outsideSibling.getAttribute("aria-hidden")).toBeNull();
        } finally {
          outsideSibling.remove();
        }
      });

      it("prevents body scroll while open, reacts to preventScroll, and restores when closed", () => {
        getDocument().body.style.overflow = "visible";

        const preventScroll = createValue(true);
        let dlgInstance!: ReturnType<typeof createDialog>;
        setup(() => {
          dlgInstance = createDialog({ id: "scroll-dialog", defaultOpen: false, preventScroll });
          return dlgInstance.Root({}, [dlgInstance.Trigger({}, "Trigger"), dlgInstance.Content({}, "Content")]);
        });

        expect(getDocument().body.style.overflow).toBe("visible");

        dlgInstance.open();
        expect(getDocument().body.style.overflow).toBe("hidden");

        preventScroll(false);
        expect(getDocument().body.style.overflow).toBe("visible");

        preventScroll(true);
        expect(getDocument().body.style.overflow).toBe("hidden");

        dlgInstance.close();
        expect(getDocument().body.style.overflow).toBe("visible");
      });

      it("has no accessibility violations (axe)", async () => {
        const root = setup(() =>
          Dialog({
            id: "a11y-dialog",
            defaultOpen: true,
            trigger: "Open Accessible Dialog",
            title: "Accessible Dialog Title",
            description: "Accessible Dialog Description",
            renderContent: () => "Body content with good contrast.",
          }),
        );

        expect(await axe(root)).toHaveNoViolations();
      });

      it("evaluates renderContent lazily on open and exposes closeDialog even with closeButton: false", () => {
        const renderSpy = vi.fn(({ closeDialog }) =>
          $button({ id: "inner-close-btn", type: "button", onclick: closeDialog }, "Done"),
        );

        const root = setup(() =>
          Dialog({
            id: "lazy-dialog",
            defaultOpen: false,
            closeButton: false,
            trigger: "Open Lazy",
            title: "Lazy Title",
            renderContent: renderSpy,
          }),
        );

        const trigger = root.querySelector("[data-part='Trigger']") as HTMLButtonElement;
        expect(renderSpy).not.toHaveBeenCalled();

        // First open
        trigger.click();
        expect(renderSpy).toHaveBeenCalledTimes(1);
        expect(typeof renderSpy.mock.calls[0][0].closeDialog).toBe("function");
        expect(renderSpy.mock.calls[0][0].closeDialog).toBe(renderSpy.mock.calls[0][0].close);

        const innerBtn = getDocument().querySelector("#inner-close-btn") as HTMLButtonElement;
        expect(innerBtn).not.toBeNull();
        innerBtn.click();
        expect(getDocument().querySelector("#lazy-dialog-content")).toBeNull();

        // Reopen runs factory again cleanly
        trigger.click();
        expect(renderSpy).toHaveBeenCalledTimes(2);
        expect(getDocument().querySelector("#lazy-dialog-content")).not.toBeNull();
      });

      it("renders cleanly when renderContent is omitted (title and description only)", () => {
        setup(() =>
          Dialog({
            id: "title-only-dialog",
            defaultOpen: true,
            trigger: "Open",
            title: "Notice",
            description: "Session expired.",
          }),
        );

        const contentEl = getDocument().querySelector("#title-only-dialog-content") as HTMLElement;
        expect(contentEl).not.toBeNull();
        expect(contentEl.querySelector("[data-part='Title']")?.textContent).toBe("Notice");
        expect(contentEl.querySelector("[data-part='Description']")?.textContent).toBe("Session expired.");
      });

      it("supports lazy renderContent with closeDialog on Tier 2 DialogContent", () => {
        const renderSpy = vi.fn(({ closeDialog }) =>
          $button({ id: "tier2-inner-close", type: "button", onclick: closeDialog }, "Dismiss"),
        );

        const root = setup(() => {
          const dlg = createDialog({ id: "tier2-lazy-dialog", defaultOpen: false });
          return dlg.Root({}, [
            dlg.Trigger({}, "Open Tier 2"),
            dlg.Portal({}, [dlg.Overlay({}), dlg.Content({ renderContent: renderSpy })]),
          ]);
        });

        const trigger = root.querySelector("[data-part='Trigger']") as HTMLButtonElement;
        expect(renderSpy).not.toHaveBeenCalled();

        trigger.click();
        expect(renderSpy).toHaveBeenCalledTimes(1);
        const btn = getDocument().querySelector("#tier2-inner-close") as HTMLButtonElement;
        expect(btn).not.toBeNull();

        btn.click();
        expect(getDocument().querySelector("[data-component='Dialog'][data-part='Content']")).toBeNull();
      });
    });

    describe("Nested Dialogs", () => {
      const waitForInteractOutside = () => new Promise((r) => setTimeout(r, 10));

      it("closes only the child dialog first on outside pointerdown, then parent on second click", async () => {
        const parentOnChange = vi.fn();
        const childOnChange = vi.fn();
        const doc = getDocument();

        const root = setup(() =>
          Dialog({
            id: "nested-parent-ptr",
            onOpenChange: parentOnChange,
            trigger: "Open Parent",
            triggerProps: { id: "nested-parent-ptr-trigger" },
            title: "Parent",
            renderContent: () =>
              Dialog({
                id: "nested-child-ptr",
                onOpenChange: childOnChange,
                trigger: "Open Child",
                triggerProps: { id: "nested-child-ptr-trigger" },
                title: "Child",
              }),
          }),
        );

        const parentTrigger = root.querySelector("#nested-parent-ptr-trigger") as HTMLButtonElement;
        parentTrigger.click();
        expect(doc.querySelector("#nested-parent-ptr-content")).not.toBeNull();

        const childTrigger = doc.querySelector("#nested-child-ptr-trigger") as HTMLButtonElement;
        childTrigger.click();
        expect(doc.querySelector("#nested-child-ptr-content")).not.toBeNull();

        await waitForInteractOutside();

        // First outside pointerdown closes only the child dialog
        doc.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true }));
        expect(doc.querySelector("#nested-child-ptr-content")).toBeNull();
        expect(doc.querySelector("#nested-parent-ptr-content")).not.toBeNull();
        expect(childOnChange).toHaveBeenLastCalledWith(false);
        expect(parentOnChange).toHaveBeenCalledTimes(1);
        expect(parentOnChange).toHaveBeenLastCalledWith(true);

        // Second outside pointerdown closes the parent dialog
        doc.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true }));
        expect(doc.querySelector("#nested-parent-ptr-content")).toBeNull();
        expect(parentOnChange).toHaveBeenLastCalledWith(false);
      });

      it("closes only the child dialog first on Escape, then parent on second Escape", () => {
        const parentOnChange = vi.fn();
        const childOnChange = vi.fn();
        const doc = getDocument();

        const root = setup(() =>
          Dialog({
            id: "nested-parent-esc",
            onOpenChange: parentOnChange,
            trigger: "Open Parent",
            triggerProps: { id: "nested-parent-esc-trigger" },
            title: "Parent",
            renderContent: () =>
              Dialog({
                id: "nested-child-esc",
                onOpenChange: childOnChange,
                trigger: "Open Child",
                triggerProps: { id: "nested-child-esc-trigger" },
                title: "Child",
              }),
          }),
        );

        (root.querySelector("#nested-parent-esc-trigger") as HTMLButtonElement).click();
        (doc.querySelector("#nested-child-esc-trigger") as HTMLButtonElement).click();
        expect(doc.querySelector("#nested-parent-esc-content")).not.toBeNull();
        expect(doc.querySelector("#nested-child-esc-content")).not.toBeNull();

        doc.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
        expect(doc.querySelector("#nested-child-esc-content")).toBeNull();
        expect(doc.querySelector("#nested-parent-esc-content")).not.toBeNull();
        expect(childOnChange).toHaveBeenLastCalledWith(false);
        expect(parentOnChange).toHaveBeenCalledTimes(1);

        doc.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
        expect(doc.querySelector("#nested-parent-esc-content")).toBeNull();
        expect(parentOnChange).toHaveBeenLastCalledWith(false);
      });

      it("keeps both dialogs open when clicking inside the child dialog", async () => {
        const doc = getDocument();

        const root = setup(() =>
          Dialog({
            id: "nested-parent-in",
            trigger: "Open Parent",
            triggerProps: { id: "nested-parent-in-trigger" },
            title: "Parent",
            renderContent: () =>
              Dialog({
                id: "nested-child-in",
                trigger: "Open Child",
                triggerProps: { id: "nested-child-in-trigger" },
                title: "Child",
                renderContent: () => $button({ id: "child-inner-btn", type: "button" }, "Inner Action"),
              }),
          }),
        );

        (root.querySelector("#nested-parent-in-trigger") as HTMLButtonElement).click();
        (doc.querySelector("#nested-child-in-trigger") as HTMLButtonElement).click();
        await waitForInteractOutside();

        const innerBtn = doc.querySelector("#child-inner-btn") as HTMLButtonElement;
        innerBtn.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true }));

        expect(doc.querySelector("#nested-child-in-content")).not.toBeNull();
        expect(doc.querySelector("#nested-parent-in-content")).not.toBeNull();
      });

      it("keeps both dialogs open when the child prevents Escape or outside pointerdown", async () => {
        const doc = getDocument();

        const root = setup(() =>
          Dialog({
            id: "nested-parent-guard",
            trigger: "Open Parent",
            triggerProps: { id: "nested-parent-guard-trigger" },
            title: "Parent",
            renderContent: () =>
              Dialog({
                id: "nested-child-guard",
                trigger: "Open Child",
                triggerProps: { id: "nested-child-guard-trigger" },
                title: "Child",
                contentProps: {
                  onEscapeKeyDown: (e) => e.preventDefault(),
                  onPointerDownOutside: (e) => e.preventDefault(),
                },
              }),
          }),
        );

        (root.querySelector("#nested-parent-guard-trigger") as HTMLButtonElement).click();
        (doc.querySelector("#nested-child-guard-trigger") as HTMLButtonElement).click();
        await waitForInteractOutside();

        doc.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
        expect(doc.querySelector("#nested-child-guard-content")).not.toBeNull();
        expect(doc.querySelector("#nested-parent-guard-content")).not.toBeNull();

        doc.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true }));
        expect(doc.querySelector("#nested-child-guard-content")).not.toBeNull();
        expect(doc.querySelector("#nested-parent-guard-content")).not.toBeNull();
      });
    });
  }
});
