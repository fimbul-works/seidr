import { createComponent, createValue, mount, type SeidrChild } from "@fimbul-works/seidr";
import { $button } from "@fimbul-works/seidr/html";
import { describeDualMode } from "@fimbul-works/seidr/testing";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import * as AlertDialogExports from "./index.js";
import { AlertDialog, createAlertDialog } from "./index.js";

describeDualMode("AlertDialog", ({ getDocument, isSSR }) => {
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

  it("exports strictly Two-Tier public API without AlertDialogFactory leak", () => {
    expect("AlertDialog" in AlertDialogExports).toBe(true);
    expect("createAlertDialog" in AlertDialogExports).toBe(true);
    expect("AlertDialogFactory" in AlertDialogExports).toBe(false);
  });

  it("renders default structure, role='alertdialog', and semantic data attributes (Tier 1)", () => {
    const root = setup(() =>
      AlertDialog({
        id: "test-alert-dialog",
        defaultOpen: true,
        trigger: "Delete Item",
        title: "Confirm Deletion",
        description: "Are you sure you want to permanently delete this item?",
        renderContent: () => "This action cannot be undone.",
      }),
    );

    const triggerEl = root.querySelector("[data-part='Trigger']") as HTMLElement;
    expect(triggerEl).not.toBeNull();
    expect(triggerEl.getAttribute("data-component")).toBe("AlertDialog");
    expect(triggerEl.getAttribute("aria-haspopup")).toBe("dialog");
    expect(triggerEl.getAttribute("aria-expanded")).toBe("true");

    if (isSSR) {
      // Option A client-only Portal skips portaled overlay/content on SSR
      expect(root.querySelector("[data-component='AlertDialog'][data-part='Content']")).toBeNull();
      expect(root.querySelector("[data-component='AlertDialog'][data-part='Overlay']")).toBeNull();
      return;
    }

    expect(triggerEl.getAttribute("aria-controls")).toBe("test-alert-dialog-content");

    const contentEl = getDocument().querySelector("[data-component='AlertDialog'][data-part='Content']") as HTMLElement;
    expect(contentEl).not.toBeNull();
    expect(contentEl.getAttribute("role")).toBe("alertdialog");
    expect(contentEl.getAttribute("id")).toBe("test-alert-dialog-content");
    expect(String(contentEl.getAttribute("tabindex"))).toBe("-1");
    expect(contentEl.getAttribute("aria-modal")).toBe("true");
    expect(contentEl.getAttribute("aria-labelledby")).toBe("test-alert-dialog-title");
    expect(contentEl.getAttribute("aria-describedby")).toBe("test-alert-dialog-description");

    const overlayEl = getDocument().querySelector("[data-component='AlertDialog'][data-part='Overlay']") as HTMLElement;
    expect(overlayEl).not.toBeNull();
    expect(overlayEl.getAttribute("aria-hidden")).toBe("true");

    expect(contentEl.parentElement).toBe(getDocument().body);
    expect(overlayEl.parentElement).toBe(getDocument().body);
    expect(root.contains(contentEl)).toBe(false);

    const titleEl = contentEl.querySelector("[data-part='Title']") as HTMLElement;
    expect(titleEl).not.toBeNull();
    expect(titleEl.getAttribute("id")).toBe("test-alert-dialog-title");
    expect(titleEl.textContent).toBe("Confirm Deletion");

    const descEl = contentEl.querySelector("[data-part='Description']") as HTMLElement;
    expect(descEl).not.toBeNull();
    expect(descEl.getAttribute("id")).toBe("test-alert-dialog-description");
    expect(descEl.textContent).toBe("Are you sure you want to permanently delete this item?");

    const closeBtn = contentEl.querySelector("[data-part='CloseButton']") as HTMLElement;
    expect(closeBtn).not.toBeNull();
    expect(closeBtn.getAttribute("aria-label")).toBe("Close");
  });

  it("renders inline inside root in both SSR and Browser when portal is false", () => {
    const root = setup(() =>
      AlertDialog({
        id: "inline-alert",
        defaultOpen: true,
        portal: false,
        trigger: "Delete",
        title: "Confirm",
        renderContent: () => "Inline alert body",
      }),
    );

    const contentEl = root.querySelector("[data-component='AlertDialog'][data-part='Content']") as HTMLElement;
    expect(contentEl).not.toBeNull();
    expect(contentEl.getAttribute("role")).toBe("alertdialog");
    expect(root.contains(contentEl)).toBe(true);
  });

  it("forwards rootProps and extra root attributes on Tier-1 AlertDialog", () => {
    const root = setup(() =>
      AlertDialog({
        id: "root-props-alert",
        className: "custom-alert-root",
        dataTestId: "alert-root-test",
        rootProps: { dir: "rtl" },
        trigger: "Open",
        renderContent: () => "Body",
      }),
    );

    const rootEl = root.querySelector("[data-component='AlertDialog'][data-part='Root']") as HTMLElement;
    expect(rootEl).not.toBeNull();
    expect(rootEl.className).toBe("custom-alert-root");
    expect(rootEl.getAttribute("data-test-id")).toBe("alert-root-test");
    expect(rootEl.getAttribute("dir")).toBe("rtl");
  });

  it("supports fine-grained composition via createAlertDialog (Tier 2)", () => {
    const root = setup(() => {
      const alertDlg = createAlertDialog({ id: "fg-alert-dialog", defaultOpen: true });
      return alertDlg.Root({}, [
        alertDlg.Trigger({ id: "alert-trigger" }, "Critical Action"),
        alertDlg.Portal({}, [
          alertDlg.Overlay({ id: "alert-overlay" }),
          alertDlg.Content({ id: "alert-content" }, [
            alertDlg.Title({}, "Warning"),
            alertDlg.Description({}, "High priority system event."),
            alertDlg.CloseButton({ id: "alert-close" }, "Dismiss"),
          ]),
        ]),
      ]);
    });

    const triggerEl = root.querySelector("#alert-trigger") as HTMLElement;
    expect(triggerEl).not.toBeNull();

    if (isSSR) {
      expect(root.querySelector("#alert-content")).toBeNull();
      return;
    }

    const contentEl = getDocument().querySelector("#alert-content") as HTMLElement;
    expect(contentEl).not.toBeNull();
    expect(contentEl.getAttribute("role")).toBe("alertdialog");
    expect(contentEl.getAttribute("data-component")).toBe("AlertDialog");
  });

  if (!isSSR) {
    describe("Browser Interactivity", () => {
      it("toggles open state when clicking the trigger", () => {
        const root = setup(() =>
          AlertDialog({
            id: "interactive-alert",
            defaultOpen: false,
            trigger: "Delete",
            title: "Prompt",
            renderContent: () => "Body",
          }),
        );

        const trigger = root.querySelector("[data-part='Trigger']") as HTMLButtonElement;
        expect(getDocument().querySelector("[data-component='AlertDialog'][data-part='Content']")).toBeNull();
        expect(trigger.getAttribute("aria-expanded")).toBe("false");
        expect(trigger.getAttribute("aria-controls")).toBeNull();

        trigger.click();
        expect(getDocument().querySelector("[data-component='AlertDialog'][data-part='Content']")).not.toBeNull();
        expect(trigger.getAttribute("aria-expanded")).toBe("true");
        expect(trigger.getAttribute("aria-controls")).toBe("interactive-alert-content");

        trigger.click();
        expect(getDocument().querySelector("[data-component='AlertDialog'][data-part='Content']")).toBeNull();
        expect(trigger.getAttribute("aria-expanded")).toBe("false");
        expect(trigger.getAttribute("aria-controls")).toBeNull();
      });

      it("closes when pressing Escape key and respects closeOnEscapeKeyDown", () => {
        const closeOnEscape = createValue(false);
        setup(() =>
          AlertDialog({
            id: "escape-alert",
            defaultOpen: true,
            closeOnEscapeKeyDown: closeOnEscape,
            trigger: "Trigger",
            renderContent: () => "Content",
          }),
        );

        expect(getDocument().querySelector("[data-component='AlertDialog'][data-part='Content']")).not.toBeNull();

        getDocument().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        expect(getDocument().querySelector("[data-component='AlertDialog'][data-part='Content']")).not.toBeNull();

        closeOnEscape(true);
        getDocument().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        expect(getDocument().querySelector("[data-component='AlertDialog'][data-part='Content']")).toBeNull();
      });

      it("closes when clicking CloseButton", () => {
        setup(() =>
          AlertDialog({
            id: "close-alert",
            defaultOpen: true,
            trigger: "Trigger",
            renderContent: () => "Content",
          }),
        );

        const closeBtn = getDocument().querySelector(
          "[data-component='AlertDialog'][data-part='CloseButton']",
        ) as HTMLButtonElement;
        expect(closeBtn).not.toBeNull();

        closeBtn.click();
        expect(getDocument().querySelector("[data-component='AlertDialog'][data-part='Content']")).toBeNull();
      });

      it("does NOT close when clicking outside by default (confirmation safety)", async () => {
        const outsideTarget = getDocument().createElement("button");
        outsideTarget.textContent = "Outside Button";
        getDocument().body.appendChild(outsideTarget);

        try {
          setup(() =>
            AlertDialog({
              id: "outside-alert",
              defaultOpen: true,
              trigger: "Trigger",
              renderContent: () => "Critical Alert Body",
            }),
          );

          expect(getDocument().querySelector("[data-component='AlertDialog'][data-part='Content']")).not.toBeNull();

          // Wait for useInteractOutside pointerdown listener registration
          await new Promise((resolve) => setTimeout(resolve, 10));

          outsideTarget.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
          // Should remain open for safety!
          expect(getDocument().querySelector("[data-component='AlertDialog'][data-part='Content']")).not.toBeNull();
        } finally {
          outsideTarget.remove();
        }
      });

      it("portals once to custom portalTarget without double-portaling", () => {
        const portalHost = getDocument().createElement("div");
        getDocument().body.appendChild(portalHost);

        try {
          setup(() =>
            AlertDialog({
              id: "portal-target-alert",
              defaultOpen: true,
              portalTarget: portalHost,
              trigger: "Open",
              renderContent: () => "Portaled Alert",
            }),
          );

          const contents = getDocument().querySelectorAll("[data-component='AlertDialog'][data-part='Content']");
          expect(contents.length).toBe(1);
          expect(contents[0].parentElement).toBe(portalHost);
        } finally {
          portalHost.remove();
        }
      });

      it("supports controlled open without desync and omits dangling ARIA when Title/Description are absent", () => {
        const openSource = createValue(false);
        const derivedOpen = openSource.as((v) => v);
        const onOpenChange = vi.fn();

        const root = setup(() =>
          AlertDialog({
            id: "controlled-alert",
            open: derivedOpen,
            onOpenChange,
            trigger: "Open",
            renderContent: () => "Alert body only",
            contentProps: { ariaLabel: "Critical action" },
          }),
        );

        const trigger = root.querySelector("[data-part='Trigger']") as HTMLButtonElement;
        trigger.click();
        expect(onOpenChange).toHaveBeenCalledWith(true);
        expect(getDocument().querySelector("#controlled-alert-content")).toBeNull();

        openSource(true);
        const contentEl = getDocument().querySelector("#controlled-alert-content") as HTMLElement;
        expect(contentEl).not.toBeNull();
        expect(contentEl.getAttribute("aria-label")).toBe("Critical action");
        expect(contentEl.getAttribute("aria-labelledby")).toBeNull();
        expect(contentEl.getAttribute("aria-describedby")).toBeNull();
      });

      it("prevents body scroll while open and restores when closed", () => {
        getDocument().body.style.overflow = "visible";

        let alertInstance!: ReturnType<typeof createAlertDialog>;
        setup(() => {
          alertInstance = createAlertDialog({ id: "scroll-alert", defaultOpen: false });
          return alertInstance.Root({}, [alertInstance.Trigger({}, "Trigger"), alertInstance.Content({}, "Content")]);
        });

        expect(getDocument().body.style.overflow).toBe("visible");

        alertInstance.open();
        expect(getDocument().body.style.overflow).toBe("hidden");

        alertInstance.close();
        expect(getDocument().body.style.overflow).toBe("visible");
      });

      it("has no accessibility violations (axe)", async () => {
        const root = setup(() =>
          AlertDialog({
            id: "a11y-alert",
            defaultOpen: true,
            trigger: "Trigger Delete",
            title: "Confirm Deletion",
            description: "Confirming this action is permanent.",
            renderContent: () => "Please confirm your action below.",
          }),
        );

        const results = await axe(root);
        expect(results).toHaveNoViolations();
      });

      it("evaluates renderContent lazily on open and exposes closeDialog even with closeButton: false", () => {
        const renderSpy = vi.fn(({ closeDialog }) => [
          $button({ id: "alert-cancel-btn", type: "button", onclick: closeDialog }, "Cancel"),
        ]);

        const root = setup(() =>
          AlertDialog({
            id: "lazy-alert",
            defaultOpen: false,
            closeButton: false,
            trigger: "Delete Account",
            title: "Delete Account?",
            description: "This cannot be undone.",
            renderContent: renderSpy,
          }),
        );

        const trigger = root.querySelector("[data-part='Trigger']") as HTMLButtonElement;
        expect(renderSpy).not.toHaveBeenCalled();

        trigger.click();
        expect(renderSpy).toHaveBeenCalledTimes(1);
        expect(typeof renderSpy.mock.calls[0][0].closeDialog).toBe("function");

        const cancelBtn = getDocument().querySelector("#alert-cancel-btn") as HTMLButtonElement;
        expect(cancelBtn).not.toBeNull();
        cancelBtn.click();
        expect(getDocument().querySelector("#lazy-alert-content")).toBeNull();

        trigger.click();
        expect(renderSpy).toHaveBeenCalledTimes(2);
        expect(getDocument().querySelector("#lazy-alert-content")).not.toBeNull();
      });
    });
  }
});
