import {
  $,
  createComponent,
  createRef,
  createValue,
  List,
  mount,
  onBeforeUnmount,
  onMounted,
  onUnmounted,
  Portal,
  type SeidrComponent,
  Show,
  Switch,
  waitForAnimations,
} from "@fimbul-works/seidr";

type LogKind = "mounted" | "before" | "aborted" | "unmounted";

interface LogEntry {
  id: number;
  time: string;
  source: string;
  kind: LogKind;
  detail: string;
}

interface ToastItem {
  id: number;
  text: string;
}

type ViewTab = "overview" | "metrics" | "settings";

let nextLogId = 1;
const logs = createValue<LogEntry[]>([]);

const pushLog = (source: string, kind: LogKind, detail: string) => {
  const now = new Date();
  const time = now.toLocaleTimeString([], { hour12: false, minute: "2-digit", second: "2-digit" });
  logs((prev) => [{ id: nextLogId++, time, source, kind, detail }, ...prev].slice(0, 40));
};

// ---------------------------------------------------------------------------
// 1. Show Modal Dialog Demo
// ---------------------------------------------------------------------------

const ExitModal = createComponent<{ id: number; onClose: () => void }>(({ id, onClose }) => {
  const backdropRef = createRef<HTMLDivElement>();

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") onClose();
  };

  onMounted(() => {
    pushLog(`Modal#${id}`, "mounted", "Portal modal opened");
    window.addEventListener("keydown", onKeyDown);
  });

  onBeforeUnmount((signal) => {
    window.removeEventListener("keydown", onKeyDown);
    const el = backdropRef();
    if (!el) return;
    pushLog(`Modal#${id}`, "before", "Waiting for CSS fade/scale exit");
    signal.addEventListener("abort", () => pushLog(`Modal#${id}`, "aborted", "Forced abort mid-exit"), { once: true });
    el.setAttribute("data-exiting", "");
    return waitForAnimations(el, { signal, subtree: true });
  });

  onUnmounted(() => {
    window.removeEventListener("keydown", onKeyDown);
    pushLog(`Modal#${id}`, "unmounted", "DOM detached & listeners cleaned");
  });

  return $(
    "div",
    {
      ref: backdropRef,
      className: "exit-modal-backdrop",
      onclick: (e: MouseEvent) => {
        if (e.target === e.currentTarget) onClose();
      },
    },
    $("div", { className: "exit-modal-card", role: "dialog", ariaModal: "true" }, [
      $("h3", `Animated Modal #${id}`),
      $(
        "p",
        "This dialog runs inside Portal + Show. Closing triggers onBeforeUnmount(signal) and awaits both backdrop fade and card scale via waitForAnimations(el, { subtree: true }).",
      ),
      $("div", { className: "exit-controls" }, [
        $("button", { type: "button", dataVariant: "primary", dataSize: "sm", onclick: onClose }, "Dismiss Modal"),
      ]),
    ]),
  );
}, "ExitModal");

// ---------------------------------------------------------------------------
// 2. List Notification Card Demo
// ---------------------------------------------------------------------------

const NotificationCard = createComponent<{
  item: () => ToastItem;
  onDismiss: (id: number) => void;
}>(({ item, onDismiss }) => {
  const rowRef = createRef<HTMLLIElement>();
  const current = item();

  onMounted(() => pushLog(`Toast#${current.id}`, "mounted", current.text));

  onBeforeUnmount((signal) => {
    const el = rowRef();
    if (!el) return;
    pushLog(`Toast#${current.id}`, "before", "Sliding out");
    signal.addEventListener("abort", () => pushLog(`Toast#${current.id}`, "aborted", "Aborted"), { once: true });
    el.setAttribute("data-exiting", "");
    return waitForAnimations(el, { signal });
  });

  onUnmounted(() => pushLog(`Toast#${current.id}`, "unmounted", "Removed from list"));

  return $("li", { ref: rowRef, className: "exit-toast-item" }, [
    $("span", `${current.text} (#${current.id})`),
    $(
      "button",
      {
        type: "button",
        dataSize: "sm",
        ariaLabel: "Dismiss notification",
        onclick: () => onDismiss(current.id),
      },
      "×",
    ),
  ]);
}, "NotificationCard");

// ---------------------------------------------------------------------------
// 3. Switch Panel Demo
// ---------------------------------------------------------------------------

const SwitchPanel = createComponent<{ tab: ViewTab; title: string; body: string }>(({ tab, title, body }) => {
  const panelRef = createRef<HTMLDivElement>();

  onMounted(() => pushLog(`View:${tab}`, "mounted", "View entered"));

  onBeforeUnmount((signal) => {
    const el = panelRef();
    if (!el) return;
    pushLog(`View:${tab}`, "before", "Playing exit transition before next view enters");
    signal.addEventListener("abort", () => pushLog(`View:${tab}`, "aborted", "Interrupted by next tab"), {
      once: true,
    });
    el.setAttribute("data-exiting", "");
    return waitForAnimations(el, { signal });
  });

  onUnmounted(() => pushLog(`View:${tab}`, "unmounted", "View cleaned up"));

  return $("div", { ref: panelRef, className: "exit-switch-panel" }, [$("h3", title), $("p", body)]);
}, "SwitchPanel");

// ---------------------------------------------------------------------------
// 4. Nested Parent/Child with Web Animations API (el.animate)
// ---------------------------------------------------------------------------

const AnimatedWaapiChild = createComponent(() => {
  const boxRef = createRef<HTMLDivElement>();

  onMounted(() => pushLog("WAAPI-Child", "mounted", "Mounted inside parent"));

  onBeforeUnmount((signal) => {
    const el = boxRef();
    if (!el) return;
    pushLog("WAAPI-Child", "before", "Running 650ms el.animate() exit");

    const anim = el.animate(
      [
        { opacity: 1, transform: "translateX(0) scale(1)" },
        { opacity: 0, transform: "translateX(36px) scale(0.92)" },
      ],
      { duration: 650, easing: "cubic-bezier(0.4, 0, 0.2, 1)", fill: "forwards" },
    );

    const onAbort = () => {
      pushLog("WAAPI-Child", "aborted", "AbortSignal cancelled animation immediately");
      anim.cancel();
    };
    signal.addEventListener("abort", onAbort, { once: true });

    return anim.finished.finally(() => {
      signal.removeEventListener("abort", onAbort);
    });
  });

  onUnmounted(() => pushLog("WAAPI-Child", "unmounted", "Child cleanup ran"));

  return $(
    "div",
    { ref: boxRef, className: "exit-nested-child" },
    "Child component using native el.animate() (.finished Promise) with AbortSignal cleanup.",
  );
}, "AnimatedWaapiChild");

const NestedParentBox = createComponent(() => {
  const parentRef = createRef<HTMLDivElement>();

  onMounted(() => pushLog("Nested-Parent", "mounted", "Mounted parent container"));

  onBeforeUnmount(() => {
    const el = parentRef();
    if (el) el.setAttribute("data-exiting", "");
    pushLog("Nested-Parent", "before", "Awaiting child exit before parent unmounts");
  });

  onUnmounted(() => pushLog("Nested-Parent", "unmounted", "Parent cleanup ran"));

  return $("div", { ref: parentRef, className: "exit-nested-parent" }, [
    $("strong", "Parent Container (stays mounted until child animation finishes)"),
    AnimatedWaapiChild(),
  ]);
}, "NestedParentBox");

// ---------------------------------------------------------------------------
// Main App
// ---------------------------------------------------------------------------

export const ExitTransitionsApp = () => {
  // 1. Modal state
  const isModalOpen = createValue(false);
  let modalSeq = 0;

  const rapidModalToggle = () => {
    isModalOpen(true);
    window.setTimeout(() => isModalOpen(false), 60);
    window.setTimeout(() => isModalOpen(true), 170);
  };

  // 2. Notification list state
  let toastSeq = 3;
  const toasts = createValue<ToastItem[]>([
    { id: 1, text: "Build succeeded" },
    { id: 2, text: "Hydration verified" },
    { id: 3, text: "Shader compiled" },
  ]);

  const addToast = () => {
    const id = ++toastSeq;
    const labels = ["Asset cached", "WebSocket connected", "Snapshot saved", "Route preloaded"];
    toasts((prev) => [...prev, { id, text: labels[id % labels.length] }]);
  };

  const dismissToast = (id: number) => {
    toasts((prev) => prev.filter((t) => t.id !== id));
  };

  // 3. Switch view state
  const activeTab = createValue<ViewTab>("overview");

  // 4. Nested parent/child manual mount state
  const nestedHostRef = createRef<HTMLDivElement>();
  const isNestedMounted = createValue(false);
  const isNestedExiting = createValue(false);
  let activeNestedComp: SeidrComponent | null = null;

  const mountNested = () => {
    const host = nestedHostRef();
    if (!host || activeNestedComp) return;
    const comp = NestedParentBox();
    activeNestedComp = comp;
    host.append(...comp.nodes);
    comp.mount();
    isNestedMounted(true);
    isNestedExiting(false);
  };

  const unmountNestedGraceful = async () => {
    if (!activeNestedComp) return;
    isNestedExiting(true);
    const comp = activeNestedComp;
    await comp.unmount();
    if (activeNestedComp === comp) {
      activeNestedComp = null;
      isNestedMounted(false);
      isNestedExiting(false);
    }
  };

  const unmountNestedForce = () => {
    if (!activeNestedComp) return;
    activeNestedComp.unmount({ force: true });
    activeNestedComp = null;
    isNestedMounted(false);
    isNestedExiting(false);
  };

  onMounted(mountNested);
  onUnmounted(() => {
    activeNestedComp?.unmount({ force: true });
    activeNestedComp = null;
  });

  return $("main", { className: "container exit-demo" }, [
    $(
      "p",
      { className: "exit-lead" },
      "Promise-based onBeforeUnmount(signal) lifecycle hooks paired with waitForAnimations() across Show, List, Switch, Portal, and nested components.",
    ),

    $("div", { className: "exit-grid" }, [
      // Section 1: Show + Portal Modal
      $("section", { className: "exit-card" }, [
        $("h2", "1. Show + Portal Modal"),
        $(
          "p",
          { className: "exit-card-desc" },
          "Closing awaits both backdrop fade and card scale keyframes. Rapid toggle force-aborts the mid-exit instance and mounts a fresh modal.",
        ),
        $("div", { className: "exit-controls" }, [
          $(
            "button",
            { type: "button", dataVariant: "primary", dataSize: "sm", onclick: () => isModalOpen(true) },
            "Open Modal",
          ),
          $(
            "button",
            { type: "button", dataSize: "sm", onclick: rapidModalToggle },
            "Rapid Open → Close → Open",
          ),
        ]),
        Show(isModalOpen, () =>
          Portal(document.body, () =>
            ExitModal({
              id: ++modalSeq,
              onClose: () => isModalOpen(false),
            }),
          ),
        ),
      ]),

      // Section 2: List Animated Notifications
      $("section", { className: "exit-card" }, [
        $("h2", "2. List Item Exit Transitions"),
        $(
          "p",
          { className: "exit-card-desc" },
          "Deleting an item starts its CSS transition via onBeforeUnmount while sibling items update independently. Clearing all animates them out together.",
        ),
        $("div", { className: "exit-controls" }, [
          $("button", { type: "button", dataVariant: "primary", dataSize: "sm", onclick: addToast }, "+ Add Toast"),
          $(
            "button",
            { type: "button", dataVariant: "error", dataSize: "sm", onclick: () => toasts([]) },
            "Clear All",
          ),
        ]),
        $(
          "ul",
          { className: "exit-toast-list" },
          List(
            toasts,
            (t) => t.id,
            (itemVal) => NotificationCard({ item: itemVal, onDismiss: dismissToast }),
          ),
        ),
      ]),

      // Section 3: Switch View Transitions
      $("section", { className: "exit-card" }, [
        $("h2", "3. Switch Sequential Exit-Then-Enter"),
        $(
          "p",
          { className: "exit-card-desc" },
          "Switching tabs plays the outgoing view's exit animation before inserting the next view. Clicking another tab mid-exit aborts and swaps cleanly.",
        ),
        $("div", { className: "exit-controls" }, [
          (
            [
              ["overview", "Overview"],
              ["metrics", "Metrics"],
              ["settings", "Settings"],
            ] as const
          ).map(([key, label]) =>
            $(
              "button",
              {
                type: "button",
                dataSize: "sm",
                dataVariant: activeTab.as((cur) => (cur === key ? "primary" : "secondary")),
                onclick: () => activeTab(key),
              },
              label,
            ),
          ),
        ]),
        $(
          "div",
          { className: "exit-switch-stage" },
          Switch(activeTab, {
            overview: () =>
              SwitchPanel({
                tab: "overview",
                title: "Overview Panel",
                body: "Single-pass fine-grained UI components wait cleanly for exit promises before swapping slots.",
              }),
            metrics: () =>
              SwitchPanel({
                tab: "metrics",
                title: "Metrics Panel",
                body: "Zero exit-animation Promises means zero microtask overhead; teardown stays synchronous by default.",
              }),
            settings: () =>
              SwitchPanel({
                tab: "settings",
                title: "Settings Panel",
                body: "Press tabs quickly mid-exit to test AbortSignal cancellation on pending Switch transitions.",
              }),
          }),
        ),
      ]),

      // Section 4: Nested Parent / Child + WAAPI
      $("section", { className: "exit-card" }, [
        $("h2", "4. Nested Parent/Child & WAAPI"),
        $(
          "p",
          { className: "exit-card-desc" },
          "Parent waits for its child's 650ms el.animate() exit before tearing down, unless unmount({ force: true }) aborts immediately.",
        ),
        $("div", { className: "exit-controls" }, [
          $(
            "button",
            {
              type: "button",
              dataVariant: "primary",
              dataSize: "sm",
              disabled: isNestedMounted,
              onclick: mountNested,
            },
            "Mount",
          ),
          $(
            "button",
            {
              type: "button",
              dataSize: "sm",
              disabled: isNestedMounted.as((m) => !m),
              onclick: unmountNestedGraceful,
            },
            isNestedExiting.as((ex) => (ex ? "Exiting…" : "Graceful Unmount")),
          ),
          $(
            "button",
            {
              type: "button",
              dataVariant: "error",
              dataSize: "sm",
              disabled: isNestedMounted.as((m) => !m),
              onclick: unmountNestedForce,
            },
            "Force Unmount",
          ),
        ]),
        $("div", { ref: nestedHostRef, className: "exit-nested-stage" }),
      ]),
    ]),

    // Live Lifecycle Event Log
    $("section", { className: "exit-card" }, [
      $("div", { className: "exit-log-header" }, [
        $("h2", "Lifecycle Event Log"),
        $("button", { type: "button", dataSize: "sm", onclick: () => logs([]) }, "Clear Log"),
      ]),
      $(
        "ul",
        { className: "exit-log-list" },
        List(
          logs,
          (entry) => entry.id,
          (entryVal) => {
            const e = entryVal();
            return $("li", { className: "exit-log-item" }, [
              $("span", { style: { opacity: "0.55" } }, e.time),
              $("span", { className: `exit-log-tag exit-log-tag-${e.kind}` }, e.kind),
              $("strong", e.source),
              $("span", { style: { opacity: "0.85" } }, e.detail),
            ]);
          },
        ),
      ),
    ]),
  ]);
};

if (!process.env.VITEST) {
  mount(ExitTransitionsApp, document.body);
}
