import {
  createComponent,
  createRef,
  createValue,
  mount,
  type ObservableValue,
  type SeidrChild,
} from "@fimbul-works/seidr";
import { describeDualMode } from "@fimbul-works/seidr/testing";
import { axe } from "vi-axe";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { mockExitAnimation } from "../test-setup/exit-animation.js";
import { createToast, createToastRegion, Toast, ToastRegion, toaster, type UseToastOptions } from "./index.js";

describeDualMode("Toast", ({ getDocument, isSSR }) => {
  let target: HTMLElement;
  let unmount: (() => void) | undefined;

  beforeEach(() => {
    vi.useFakeTimers();
    toaster.clear();
  });

  afterEach(() => {
    unmount?.();
    unmount = undefined;
    target?.remove();
    toaster.clear();
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  const setup = (factory: () => SeidrChild) => {
    const doc = getDocument();
    target = doc.createElement("div");
    doc.body.appendChild(target);
    const App = createComponent(factory);
    unmount = mount(App, target);
    return target;
  };

  const showTestToast = (options: Partial<UseToastOptions> = {}, region?: string) =>
    toaster.show(
      ({ toastId, region: regionInstance }) =>
        Toast({
          toastId,
          region: regionInstance,
          title: "Toast Title",
          description: "Toast Description",
          showProgress: true,
          ...options,
        }),
      region ? { region } : undefined,
    );

  it("should render ToastRegion and ToastList with default ARIA attributes and semantic annotations", () => {
    const root = setup(() => ToastRegion({ id: "test-region" }));

    const regionEl = root.querySelector("[role='region']") as HTMLElement;
    const listEl = root.querySelector("ol") as HTMLElement;

    expect(regionEl).not.toBeNull();
    expect(listEl).not.toBeNull();
    expect(regionEl.getAttribute("data-component")).toBe("Toast");
    expect(regionEl.getAttribute("data-part")).toBe("Region");
    expect(regionEl.getAttribute("aria-label")).toBe("Notifications (alt+T)");
    expect(regionEl.hasAttribute("data-top-layer")).toBe(true);
    expect(regionEl.hasAttribute("data-seidr-top-layer")).toBe(true);
    expect(regionEl.style.pointerEvents).toBe("none");

    expect(listEl.getAttribute("data-component")).toBe("Toast");
    expect(listEl.getAttribute("data-part")).toBe("List");
  });

  it("should support custom ariaLabel with {hotkey} replacement", () => {
    const root = setup(() =>
      ToastRegion({
        ariaLabel: "System Alerts - {hotkey}",
        hotkey: ["ctrlKey", "KeyM"],
      }),
    );

    const regionEl = root.querySelector("[role='region']") as HTMLElement;
    expect(regionEl.getAttribute("aria-label")).toBe("System Alerts - ctrl+M");
  });

  it("should render a toast with correct ARIA roles, title, description, and priority", () => {
    const root = setup(() => ToastRegion({}));

    showTestToast({ priority: "high" });

    const toastEl = root.querySelector("[role='status']") as HTMLElement;
    const titleEl = root.querySelector("[data-part='Title']") as HTMLElement;
    const descEl = root.querySelector("[data-part='Description']") as HTMLElement;
    const closeBtn = root.querySelector("[data-part='CloseButton']") as HTMLButtonElement;
    const trackEl = root.querySelector("[data-part='ProgressTrack']") as HTMLElement;
    const fillEl = root.querySelector("[data-part='ProgressFill']") as HTMLElement;
    const regionEl = root.querySelector("[role='region']") as HTMLElement;

    expect(toastEl).not.toBeNull();
    expect(toastEl.getAttribute("data-component")).toBe("Toast");
    expect(toastEl.getAttribute("data-part")).toBe("Root");
    expect(toastEl.getAttribute("aria-live")).toBe("assertive");
    expect(toastEl.getAttribute("aria-atomic")).toBe("true");
    expect(toastEl.getAttribute("aria-labelledby")).toBe(titleEl.id);
    expect(toastEl.getAttribute("aria-describedby")).toBe(descEl.id);
    expect(toastEl.hasAttribute("data-opened")).toBe(true);
    expect(toastEl.getAttribute("data-swipe-direction")).toBe("right");
    expect(regionEl.style.pointerEvents).toBe("auto");

    expect(titleEl.textContent).toBe("Toast Title");
    expect(descEl.textContent).toBe("Toast Description");
    expect(closeBtn.getAttribute("aria-label")).toBe("Close");
    expect(trackEl.getAttribute("role")).toBe("presentation");
    expect(trackEl.getAttribute("aria-hidden")).toBe("true");
    expect(fillEl).not.toBeNull();
  });

  it("should set aria-live='polite' when priority is 'low'", () => {
    const root = setup(() => ToastRegion({}));
    showTestToast({ priority: "low" });

    const toastEl = root.querySelector("[role='status']") as HTMLElement;
    expect(toastEl.getAttribute("aria-live")).toBe("polite");
  });

  it("should auto-close after duration on client and respect toast duration override", () => {
    if (isSSR) return;

    const root = setup(() => ToastRegion({ duration: 3000 }));

    showTestToast({ duration: 1000 });
    expect(root.querySelectorAll("[role='status']").length).toBe(1);

    vi.advanceTimersByTime(1000);
    expect(root.querySelectorAll("[role='status']").length).toBe(0);
  });

  it("should not auto-close when persistent is true", () => {
    if (isSSR) return;

    const root = setup(() => ToastRegion({ duration: 1000 }));

    showTestToast({ persistent: true });
    expect(root.querySelectorAll("[role='status']").length).toBe(1);

    vi.advanceTimersByTime(5000);
    expect(root.querySelectorAll("[role='status']").length).toBe(1);
  });

  it("should close when clicking CloseButton or calling toaster.dismiss", () => {
    if (isSSR) return;

    const root = setup(() => ToastRegion({}));

    showTestToast();
    const closeBtn = root.querySelector("[data-part='CloseButton']") as HTMLButtonElement;
    expect(closeBtn).not.toBeNull();

    closeBtn.dispatchEvent(new Event("click", { bubbles: true }));
    expect(root.querySelectorAll("[role='status']").length).toBe(0);

    const id2 = showTestToast();
    expect(root.querySelectorAll("[role='status']").length).toBe(1);

    toaster.dismiss(id2);
    expect(root.querySelectorAll("[role='status']").length).toBe(0);
  });

  it("releases the queue slot immediately while the updated toast finishes exiting", async () => {
    if (isSSR) return;
    const root = setup(() => ToastRegion({ limit: 1 }));
    const id = showTestToast();
    const cancelEntrance = vi.fn();
    toaster.update(id, ({ toastId, region }) => {
      const toast = createToast({ toastId, region });
      const el = toast.Root({}, toast.Title({}, "Updated"));
      Object.defineProperty(el, "getAnimations", {
        configurable: true,
        value: () => [{ animationName: "enter", cancel: cancelEntrance }],
      });
      return el;
    });
    const updated = root.querySelector<HTMLElement>("[role='status']")!;
    expect(cancelEntrance).toHaveBeenCalledTimes(1);
    expect(updated.style.animation).toBe("");
    const finish = mockExitAnimation(updated);
    const next = showTestToast();
    toaster.dismiss(id);

    expect(toaster.isActive(id)).toBe(false);
    expect(toaster.isActive(next)).toBe(true);
    expect(updated.matches("[data-exiting][inert][data-closed]")).toBe(true);
    expect(root.querySelectorAll("[role='status']")).toHaveLength(2);
    expect(root.querySelector("[role='status']:not([inert])")?.textContent).toContain("Toast Title");
    await finish();
    expect(updated.isConnected).toBe(false);
    expect(root.querySelectorAll("[role='status']")).toHaveLength(1);
  });

  it("should close when pressing Escape key on Toast.Root", () => {
    if (isSSR) return;

    const root = setup(() => ToastRegion({}));
    showTestToast();

    const toastEl = root.querySelector("[role='status']") as HTMLElement;
    expect(toastEl).not.toBeNull();

    toastEl.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(root.querySelectorAll("[role='status']").length).toBe(0);
  });

  it("should update toast in-place via toaster.update and support toaster.promise", async () => {
    const root = setup(() => ToastRegion({}));

    const id = toaster.show(({ toastId, region }) => Toast({ toastId, region, title: "Initial Toast" }));
    expect(root.querySelector("[data-part='Title']")?.textContent).toBe("Initial Toast");

    toaster.update(id, ({ toastId, region }) => Toast({ toastId, region, title: "Updated Toast" }));
    expect(root.querySelector("[data-part='Title']")?.textContent).toBe("Updated Toast");

    toaster.clear();

    let resolvePromise!: (val: string) => void;
    const asyncTask = new Promise<string>((r) => {
      resolvePromise = r;
    });

    toaster.promise(asyncTask, ({ toastId, region, state, data }) =>
      Toast({
        toastId,
        region,
        title: `${state}: ${data ?? "loading"}`,
      }),
    );

    expect(root.querySelector("[data-part='Title']")?.textContent).toBe("pending: loading");

    resolvePromise("done");
    await Promise.resolve();
    await Promise.resolve();

    expect(root.querySelector("[data-part='Title']")?.textContent).toBe("fulfilled: done");
  });

  it("should enforce region limit and support multiple regions via regionId", () => {
    const root = setup(() => [
      ToastRegion({ limit: 2, listProps: { id: "default-list" } }),
      ToastRegion({ regionId: "secondary", limit: 2, listProps: { id: "secondary-list" } }),
    ]);

    showTestToast({ title: "Default 1" });
    showTestToast({ title: "Default 2" });
    showTestToast({ title: "Default 3" });
    showTestToast({ title: "Secondary 1" }, "secondary");

    const defaultList = root.querySelector("#default-list")!;
    const secondaryList = root.querySelector("#secondary-list")!;

    expect(defaultList.querySelectorAll("[role='status']").length).toBe(2);
    expect(secondaryList.querySelectorAll("[role='status']").length).toBe(1);
  });

  it("should pause timers on pointermove/focusin and resume on pointerleave/focusout", () => {
    if (isSSR) return;

    const root = setup(() => ToastRegion({ duration: 1000, pauseOnInteraction: true }));
    showTestToast();

    const listEl = root.querySelector("[data-part='List']") as HTMLElement;
    expect(root.querySelectorAll("[role='status']").length).toBe(1);

    listEl.dispatchEvent(new Event("focusin", { bubbles: true }));
    vi.advanceTimersByTime(2000);
    expect(root.querySelectorAll("[role='status']").length).toBe(1);

    listEl.dispatchEvent(new Event("focusout", { bubbles: true }));
    vi.advanceTimersByTime(1000);
    expect(root.querySelectorAll("[role='status']").length).toBe(0);
  });

  it("should support Tier 2 fine-grained createToastRegion and createToast", () => {
    const root = setup(() => {
      const region = createToastRegion({ id: "fine-region" });
      return region.Region({}, [region.List({})]);
    });

    toaster.show(({ toastId, region }) => {
      const t = createToast({ toastId, region });
      return t.Root({}, [
        t.Title({}, "Custom Title"),
        t.Description({}, "Custom Description"),
        t.CloseButton({}, "Dismiss"),
        t.ProgressTrack({}, [t.ProgressFill({})]),
      ]);
    });

    expect(root.querySelector("[data-part='Title']")?.textContent).toBe("Custom Title");
    expect(root.querySelector("[data-part='Description']")?.textContent).toBe("Custom Description");
    expect(root.querySelector("[data-part='CloseButton']")?.textContent).toBe("Dismiss");
  });

  it("should portal ToastRegion into getDocument().body when portalTarget is provided", () => {
    const doc = getDocument();
    const root = setup(() =>
      ToastRegion({
        id: "portaled-toast-region",
        portalTarget: doc.body,
      }),
    );

    showTestToast({ title: "Portaled Toast!" });

    // Region should never render inside the app root container when portaled
    expect(root.querySelector("#portaled-toast-region")).toBeNull();
    const portaledRegion = doc.body.querySelector("#portaled-toast-region") as HTMLElement | null;

    if (isSSR) {
      // Core Portal is client-only and skips rendering portaled content on SSR
      expect(portaledRegion).toBeNull();
    } else {
      expect(portaledRegion).not.toBeNull();
      expect(portaledRegion?.parentElement).toBe(doc.body);
      expect(portaledRegion?.textContent).toContain("Portaled Toast!");
    }
  });

  it("should not leak dismissed entries in toastStore on toaster.dismiss and toaster.clear", () => {
    const root = setup(() => ToastRegion({ limit: 1 }));

    const id1 = showTestToast({ title: "Visible Toast", persistent: true });
    const id2 = showTestToast({ title: "Queued Toast", persistent: true });

    expect(toaster.toasts().length).toBe(2);
    expect(toaster.isActive(id1)).toBe(true);
    expect(toaster.isActive(id2)).toBe(true);
    expect(root.querySelectorAll("[role='status']").length).toBe(1);

    // Dismissing the visible toast removes it from toastStore immediately (no leak) and promotes queued toast
    toaster.dismiss(id1);
    expect(toaster.toasts().length).toBe(1);
    expect(toaster.get(id1)).toBeUndefined();
    expect(toaster.isActive(id1)).toBe(false);
    expect(toaster.toasts()[0]?.id).toBe(id2);
    expect(root.querySelector("[data-part='Title']")?.textContent).toBe("Queued Toast");

    // Dismissing the remaining toast leaves toastStore completely empty
    toaster.dismiss(id2);
    expect(toaster.toasts().length).toBe(0);
    expect(toaster.get(id2)).toBeUndefined();
    expect(root.querySelectorAll("[role='status']").length).toBe(0);

    // Add more toasts and clear them
    showTestToast({ title: "Batch 1", persistent: true });
    showTestToast({ title: "Batch 2", persistent: true });
    expect(toaster.toasts().length).toBe(2);

    toaster.clear();
    expect(toaster.toasts().length).toBe(0);
    expect(root.querySelectorAll("[role='status']").length).toBe(0);
  });

  it("should respect e.defaultPrevented in ToastCloseButton and ToastRoot keydown", () => {
    if (isSSR) return;

    const root = setup(() => ToastRegion({}));
    toaster.show(({ toastId, region }) =>
      Toast({
        toastId,
        region,
        title: "Guarded Toast",
        persistent: true,
        rootProps: {
          onkeydown: (e) => e.preventDefault(),
        },
        closeButtonProps: {
          onclick: (e) => e.preventDefault(),
        },
      }),
    );

    const toastEl = root.querySelector("[role='status']") as HTMLElement;
    const closeBtn = root.querySelector("[data-part='CloseButton']") as HTMLButtonElement;

    toastEl.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    expect(root.querySelectorAll("[role='status']").length).toBe(1);

    closeBtn.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    expect(root.querySelectorAll("[role='status']").length).toBe(1);
  });

  it("should respect e.defaultPrevented on swipeEnd and not leak click suppressor after swipe cancel", () => {
    if (isSSR) return;

    const root = setup(() => ToastRegion({ swipeDirection: "right", swipeThreshold: 50 }));
    let preventSwipeEnd = true;

    showTestToast({
      persistent: true,
      onSwipeEnd: (e) => {
        if (preventSwipeEnd) {
          e.preventDefault();
        }
      },
    });

    const toastEl = root.querySelector("[role='status']") as HTMLElement;
    const closeBtn = root.querySelector("[data-part='CloseButton']") as HTMLButtonElement;

    // Synthetic events do not register an active pointer with jsdom.
    const simulateCapture = (element: HTMLElement) => {
      const captured = new Set<number>();
      element.setPointerCapture = (id) => captured.add(id);
      element.hasPointerCapture = (id) => captured.has(id);
      element.releasePointerCapture = (id) => captured.delete(id);
    };
    simulateCapture(toastEl);
    const makePointerEvent = (type: string, clientX: number) =>
      new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, pointerType: "mouse", clientX });

    // 1. Swipe past threshold with preventDefault() -> should NOT close
    toastEl.dispatchEvent(makePointerEvent("pointerdown", 0));
    toastEl.dispatchEvent(makePointerEvent("pointermove", 10));
    expect(toastEl.hasPointerCapture(1)).toBe(true);
    toastEl.dispatchEvent(makePointerEvent("pointermove", 80));
    expect(toastEl.style.getPropertyValue("--seidr-toast-swipe-move-x")).toBe("80px");
    toastEl.dispatchEvent(makePointerEvent("pointerup", 80));
    expect(toastEl.hasPointerCapture(1)).toBe(false);

    expect(root.querySelectorAll("[role='status']").length).toBe(1);
    expect(toastEl.style.getPropertyValue("--seidr-toast-swipe-move-x")).toBe("");

    // 2. Swipe below threshold (cancel) without a follow-up ghost click -> next legitimate click must NOT be eaten
    toastEl.dispatchEvent(makePointerEvent("pointerdown", 0));
    toastEl.dispatchEvent(makePointerEvent("pointermove", 10));
    expect(toastEl.hasPointerCapture(1)).toBe(true);
    toastEl.dispatchEvent(makePointerEvent("pointermove", 25));
    toastEl.dispatchEvent(makePointerEvent("pointerup", 25));
    expect(toastEl.hasPointerCapture(1)).toBe(false);
    expect(toastEl.getAttribute("data-swipe")).toBe("cancel");

    // Advance macrotask timer so the ghost-click suppressor auto-cleans
    vi.advanceTimersByTime(0);

    const clickEvent = new MouseEvent("click", { bubbles: true, cancelable: true });
    closeBtn.dispatchEvent(clickEvent);
    expect(clickEvent.defaultPrevented).toBe(false);
    expect(root.querySelectorAll("[role='status']").length).toBe(0);

    // 3. Swipe past threshold without preventDefault() -> closes toast
    preventSwipeEnd = false;
    showTestToast({ persistent: true });
    const toastEl2 = root.querySelector("[role='status']") as HTMLElement;
    simulateCapture(toastEl2);
    toastEl2.dispatchEvent(makePointerEvent("pointerdown", 0));
    toastEl2.dispatchEvent(makePointerEvent("pointermove", 10));
    expect(toastEl2.hasPointerCapture(1)).toBe(true);
    toastEl2.dispatchEvent(makePointerEvent("pointermove", 80));
    toastEl2.dispatchEvent(makePointerEvent("pointerup", 80));
    expect(toastEl2.hasPointerCapture(1)).toBe(false);
    expect(root.querySelectorAll("[role='status']").length).toBe(0);
  });

  it("should watch reactive persistent changes and pause/resume auto-dismiss", () => {
    if (isSSR) return;

    const persistent = createValue(true);
    const root = setup(() => ToastRegion({ duration: 1000 }));

    showTestToast({ persistent });
    expect(root.querySelectorAll("[role='status']").length).toBe(1);

    // Remains open while persistent is true
    vi.advanceTimersByTime(2000);
    expect(root.querySelectorAll("[role='status']").length).toBe(1);

    // Turning persistent off starts auto-dismiss countdown
    persistent(false);
    vi.advanceTimersByTime(500);
    expect(root.querySelectorAll("[role='status']").length).toBe(1);

    // Turning persistent back on pauses auto-dismiss countdown
    persistent(true);
    vi.advanceTimersByTime(2000);
    expect(root.querySelectorAll("[role='status']").length).toBe(1);

    // Turning persistent off resumes with remaining ~500ms
    persistent(false);
    vi.advanceTimersByTime(500);
    expect(root.querySelectorAll("[role='status']").length).toBe(0);
  });

  it("should update --seidr-toast-progress-fill-width, preserve user styles, and reset on duration change", () => {
    if (isSSR) return;

    const duration = createValue(1000) as ObservableValue<number | undefined>;
    const root = setup(() => ToastRegion({}));

    toaster.show(({ toastId, region }) =>
      Toast({
        toastId,
        region,
        title: "Progress Toast",
        duration,
        showProgress: true,
        progressFillProps: {
          style: { opacity: "0.75" },
        },
      }),
    );

    const fillEl = root.querySelector("[data-part='ProgressFill']") as HTMLElement;
    expect(fillEl.style.opacity).toBe("0.75");
    expect(fillEl.style.getPropertyValue("--seidr-toast-progress-fill-width")).toBe("100%");

    vi.advanceTimersByTime(500);
    const midWidth = Number.parseInt(fillEl.style.getPropertyValue("--seidr-toast-progress-fill-width"), 10);
    expect(midWidth).toBeLessThan(70);
    expect(midWidth).toBeGreaterThan(20);

    // Changing duration resets progress fill cleanly back to 100%
    duration(2000);
    expect(fillEl.style.getPropertyValue("--seidr-toast-progress-fill-width")).toBe("100%");

    vi.advanceTimersByTime(2000);
    expect(root.querySelectorAll("[role='status']").length).toBe(0);
  });

  it("should forward refs on ToastList and ToastRoot and clear them on unmount", () => {
    let listRef!: ReturnType<typeof createRef<HTMLOListElement>>;
    let toastRef!: ReturnType<typeof createRef<HTMLLIElement>>;

    const root = setup(() => {
      listRef = createRef<HTMLOListElement>();
      return ToastRegion({ listProps: { ref: listRef } });
    });
    expect(listRef()).toBe(root.querySelector("[data-part='List']"));

    const id = toaster.show(({ toastId, region }) => {
      toastRef = createRef<HTMLLIElement>();
      return Toast({
        toastId,
        region,
        title: "Ref Toast",
        persistent: true,
        rootProps: { ref: toastRef },
      });
    });

    expect(toastRef()).toBe(root.querySelector("[role='status']"));

    toaster.dismiss(id);
    expect(toastRef()).toBeNull();

    unmount?.();
    unmount = undefined;
    expect(listRef()).toBeNull();
  });

  it("should pass axe accessibility checks", async () => {
    if (isSSR) return;
    vi.useRealTimers();

    const root = setup(() => ToastRegion({ id: "axe-toast-region" }));
    showTestToast({ persistent: true });

    expect(
      await axe(root, {
        rules: {
          // Kobalte specifies <ol> for Toast.List and <li role="status"> for Toast.Root
          "aria-allowed-role": { enabled: false },
          list: { enabled: false },
        },
      }),
    ).toHaveNoViolations();
  });

  it("should respect static limit and reactive Value<number> limit", () => {
    const staticRoot = setup(() => ToastRegion({ id: "static-limit-region", limit: 2 }));
    showTestToast({ title: "T1", persistent: true });
    showTestToast({ title: "T2", persistent: true });
    showTestToast({ title: "T3", persistent: true });

    expect(staticRoot.querySelectorAll("[role='status']").length).toBe(2);
    unmount?.();
    unmount = undefined;
    target?.remove();
    toaster.clear();

    let limitVal!: ReturnType<typeof createValue<number>>;
    const reactiveRoot = setup(() => {
      limitVal = createValue(2);
      return ToastRegion({ id: "reactive-limit-region", limit: limitVal });
    });
    showTestToast({ title: "R1", persistent: true });
    showTestToast({ title: "R2", persistent: true });
    showTestToast({ title: "R3", persistent: true });

    expect(reactiveRoot.querySelectorAll("[role='status']").length).toBe(2);

    if (!isSSR) {
      limitVal(3);
      expect(reactiveRoot.querySelectorAll("[role='status']").length).toBe(3);
    }
  });

  it("should cleanly update Tier 2 createToast items via toaster.update and toaster.promise without leaking timers", async () => {
    const root = setup(() => ToastRegion({}));

    const id = toaster.show(({ toastId, region }) => {
      const t = createToast({ toastId, region, duration: 500 });
      return t.Root({}, [t.Title({}, "Tier 2 Initial"), t.Description({}, "Initial description")]);
    });
    expect(root.querySelector("[data-part='Title']")?.textContent).toBe("Tier 2 Initial");

    toaster.update(id, ({ toastId, region }) => {
      const t = createToast({ toastId, region, persistent: true });
      return t.Root({}, [t.Title({}, "Tier 2 Updated"), t.Description({}, "Updated description")]);
    });
    expect(root.querySelectorAll("[role='status']").length).toBe(1);
    expect(root.querySelector("[data-part='Title']")?.textContent).toBe("Tier 2 Updated");

    // Previous timed Tier 2 toast must have cleaned up its timer on update
    if (!isSSR) {
      vi.advanceTimersByTime(1000);
      expect(root.querySelectorAll("[role='status']").length).toBe(1);
      expect(root.querySelector("[data-part='Title']")?.textContent).toBe("Tier 2 Updated");
    }

    toaster.clear();

    let resolveTask!: (val: string) => void;
    const task1 = new Promise<string>((r) => {
      resolveTask = r;
    });
    toaster.promise(task1, ({ toastId, region, state, data }) => {
      const t = createToast({ toastId, region, persistent: state === "pending" });
      return t.Root({}, [t.Title({}, `${state}: ${data ?? "waiting"}`)]);
    });

    expect(root.querySelector("[data-part='Title']")?.textContent).toBe("pending: waiting");
    resolveTask("ok");
    await Promise.resolve();
    await Promise.resolve();
    expect(root.querySelector("[data-part='Title']")?.textContent).toBe("fulfilled: ok");

    toaster.clear();

    let rejectTask!: (err: Error) => void;
    const task2 = new Promise<string>((_, rej) => {
      rejectTask = rej;
    });
    toaster.promise<string, Error>(task2, ({ toastId, region, state, error }) => {
      const t = createToast({ toastId, region, persistent: state === "pending" });
      return t.Root({}, [t.Title({}, `${state}: ${error?.message ?? "waiting"}`)]);
    });

    expect(root.querySelector("[data-part='Title']")?.textContent).toBe("pending: waiting");
    rejectTask(new Error("boom"));
    await Promise.resolve();
    await Promise.resolve();
    expect(root.querySelector("[data-part='Title']")?.textContent).toBe("rejected: boom");
  });
});
