import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getAppState } from "../app-state/get-app-state.js";
import { DATA_KEY_COMPONENT_CURSOR } from "../component/component-scope.js";
import { createComponent } from "../component/create-component.js";
import { List } from "../components/list.js";
import { Portal } from "../components/portal.js";
import { Show } from "../components/show.js";
import { Switch } from "../components/switch.js";
import { mount } from "../dom/mount.js";
import { waitForAnimations } from "../dom/wait-for-animations.js";
import { $ } from "../element/index.js";
import { $div, $li, $span, $ul } from "../elements/index.js";
import { createValue } from "../observable/value.js";
import { describeDualMode } from "../test-setup/dual-mode.js";
import { onBeforeUnmount } from "./on-before-unmount.js";
import { onUnmounted } from "./on-unmounted.js";

const flushMicrotasks = async () => {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
};

const createDeferred = () => {
  let resolve!: () => void;
  const promise = new Promise<void>((res) => {
    resolve = res;
  });
  return { promise, resolve };
};

describeDualMode("onBeforeUnmount & waitForAnimations", ({ getDocument, isSSR }) => {
  let container: HTMLDivElement;

  beforeEach(() => {
    const doc = getDocument();
    container = doc.createElement("div");
    doc.body.appendChild(container);
  });

  afterEach(() => {
    container?.remove();
  });

  it("warns when called outside a component scope in test mode", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    getAppState().deleteData(DATA_KEY_COMPONENT_CURSOR);

    onBeforeUnmount(() => {});

    expect(warnSpy).toHaveBeenCalled();
    warnSpy.mockRestore();
  });

  it("completes unmount synchronously when no Promise is returned", () => {
    const beforeSpy = vi.fn();
    const unmountedSpy = vi.fn();

    const Comp = createComponent(() => {
      onBeforeUnmount(beforeSpy);
      onUnmounted(unmountedSpy);
      return $div({ id: "sync-exit" }, "Sync");
    }, "SyncComp");

    const instance = mount(Comp, container);
    expect(container.querySelector("#sync-exit")).not.toBeNull();

    const res = instance();
    expect(res).toBeUndefined();
    expect(container.querySelector("#sync-exit")).toBeNull();
    expect(unmountedSpy).toHaveBeenCalledTimes(1);

    if (isSSR) {
      expect(beforeSpy).not.toHaveBeenCalled();
    } else {
      expect(beforeSpy).toHaveBeenCalledTimes(1);
    }
  });

  if (isSSR) {
    it("skips onBeforeUnmount and removes DOM synchronously in SSR mode", () => {
      const beforeSpy = vi.fn(async () => {});
      const unmountedSpy = vi.fn();

      const Comp = createComponent(() => {
        onBeforeUnmount(beforeSpy);
        onUnmounted(unmountedSpy);
        return $div({ id: "ssr-exit" }, "SSR");
      }, "SSRComp");

      const comp = Comp();
      const doc = getDocument();
      comp.nodes.forEach((n) => doc.body.appendChild(n));
      comp.mount();

      const res = comp.unmount();
      expect(res).toBeUndefined();
      expect(beforeSpy).not.toHaveBeenCalled();
      expect(unmountedSpy).toHaveBeenCalledTimes(1);
      expect(doc.querySelector("#ssr-exit")).toBeNull();
    });
  }

  if (!isSSR) {
    describe("Browser Async Exit Lifecycle", () => {
      it("defers DOM removal and onUnmounted until the returned Promise resolves", async () => {
        const deferred = createDeferred();
        const order: string[] = [];

        const Comp = createComponent(() => {
          onBeforeUnmount((signal) => {
            order.push(`before:${signal.aborted}`);
            return deferred.promise;
          });
          onUnmounted(() => {
            order.push("unmounted");
          });
          return $div({ id: "async-node" }, "Exiting");
        }, "AsyncComp");

        const comp = Comp();
        container.append(...comp.nodes);
        comp.mount();

        const unmountResult = comp.unmount();
        expect(unmountResult).toBeInstanceOf(Promise);
        expect(comp.isUnmounting).toBe(true);
        expect(container.querySelector("#async-node")).not.toBeNull();
        expect(order).toEqual(["before:false"]);

        // Calling unmount() again while exiting returns the same lifecycle without re-running onBeforeUnmount
        const secondResult = comp.unmount();
        expect(secondResult).toBe(unmountResult);
        expect(order).toEqual(["before:false"]);

        deferred.resolve();
        await unmountResult;

        expect(comp.isUnmounting).toBe(false);
        expect(comp.isMounted).toBe(false);
        expect(container.querySelector("#async-node")).toBeNull();
        expect(order).toEqual(["before:false", "unmounted"]);
      });

      it("makes parent await already-exiting child before finalizing parent teardown", async () => {
        const deferred = createDeferred();
        const events: string[] = [];

        const Child = createComponent(() => {
          onBeforeUnmount(() => {
            events.push("child:before");
            return deferred.promise;
          });
          onUnmounted(() => events.push("child:unmounted"));
          return $span({ id: "exiting-child" }, "Child");
        }, "ExitingChild");

        let childComp!: ReturnType<typeof Child>;
        const Parent = createComponent(() => {
          childComp = Child();
          onUnmounted(() => events.push("parent:unmounted"));
          return $div({ id: "exiting-parent" }, childComp);
        }, "ParentWithExitingChild");

        const parentComp = Parent();
        container.append(...parentComp.nodes);
        parentComp.mount();

        // Child starts exiting first
        const childPromise = childComp.unmount();
        expect(childPromise).toBeInstanceOf(Promise);
        expect(container.querySelector("#exiting-child")).not.toBeNull();

        // Parent unmounts while child is still exiting
        const parentPromise = parentComp.unmount();
        expect(parentPromise).toBeInstanceOf(Promise);
        expect(container.querySelector("#exiting-parent")).not.toBeNull();
        expect(events).toEqual(["child:before"]);

        deferred.resolve();
        await parentPromise;

        expect(container.querySelector("#exiting-parent")).toBeNull();
        expect(container.querySelector("#exiting-child")).toBeNull();
        expect(events).toContain("child:unmounted");
        expect(events).toContain("parent:unmounted");
        expect(events.filter((e) => e === "child:unmounted")).toHaveLength(1);
      });

      it("synchronizes parent teardown when parent unmounts an animated child", async () => {
        const deferred = createDeferred();
        const events: string[] = [];

        const Child = createComponent(() => {
          onBeforeUnmount(() => {
            events.push("child:before");
            return deferred.promise;
          });
          onUnmounted(() => events.push("child:unmounted"));
          return $span({ id: "sync-child" }, "Child");
        }, "SyncExitChild");

        const Parent = createComponent(() => {
          onBeforeUnmount(() => {
            events.push("parent:before");
          });
          onUnmounted(() => events.push("parent:unmounted"));
          return $div({ id: "sync-parent" }, Child());
        }, "SyncExitParent");

        const parentComp = Parent();
        container.append(...parentComp.nodes);
        parentComp.mount();

        const promise = parentComp.unmount();
        expect(promise).toBeInstanceOf(Promise);
        expect(events).toEqual(["parent:before", "child:before"]);
        expect(container.querySelector("#sync-parent")).not.toBeNull();
        expect(container.querySelector("#sync-child")).not.toBeNull();

        deferred.resolve();
        await promise;

        expect(container.querySelector("#sync-parent")).toBeNull();
        expect(container.querySelector("#sync-child")).toBeNull();
        expect(events).toEqual(["parent:before", "child:before", "parent:unmounted", "child:unmounted"]);
      });

      it("aborts pending animations and runs all onUnmounted hooks immediately on force unmount", async () => {
        const deferred = createDeferred();
        const events: string[] = [];
        let capturedSignal!: AbortSignal;

        const Child = createComponent(() => {
          onBeforeUnmount((signal) => {
            capturedSignal = signal;
            signal.addEventListener("abort", () => events.push("child:aborted"), { once: true });
            events.push("child:before");
            return deferred.promise;
          });
          onUnmounted(() => events.push("child:unmounted"));
          return $span({ id: "force-child" }, "Child");
        }, "ForceChild");

        const Parent = createComponent(() => {
          onUnmounted(() => events.push("parent:unmounted"));
          return $div({ id: "force-parent" }, Child());
        }, "ForceParent");

        const parentComp = Parent();
        container.append(...parentComp.nodes);
        parentComp.mount();

        // Start graceful exit on parent
        void parentComp.unmount();
        expect(capturedSignal.aborted).toBe(false);
        expect(container.querySelector("#force-parent")).not.toBeNull();

        // Force unmount while promise is still pending
        parentComp.unmount({ force: true });

        expect(capturedSignal.aborted).toBe(true);
        expect(container.querySelector("#force-parent")).toBeNull();
        expect(container.querySelector("#force-child")).toBeNull();
        expect(events).toEqual(["child:before", "parent:unmounted", "child:aborted", "child:unmounted"]);

        // Resolving orphaned promise later must be a no-op
        deferred.resolve();
        await flushMicrotasks();
        expect(events.filter((e) => e === "child:unmounted")).toHaveLength(1);
        expect(events.filter((e) => e === "parent:unmounted")).toHaveLength(1);
      });

      it("handles Show rapid toggle (true -> false -> true mid-exit) without duplicating nodes", async () => {
        const isOpen = createValue(true);
        const exitDeferreds: ReturnType<typeof createDeferred>[] = [];
        const events: string[] = [];
        let instanceCount = 0;

        const Modal = createComponent(() => {
          const myId = ++instanceCount;
          events.push(`mount:${myId}`);
          onBeforeUnmount((signal) => {
            const d = createDeferred();
            exitDeferreds.push(d);
            events.push(`before:${myId}`);
            signal.addEventListener("abort", () => {
              events.push(`abort:${myId}`);
              d.resolve();
            });
            return d.promise;
          });
          onUnmounted(() => events.push(`unmounted:${myId}`));
          return $div({ className: "modal-card", id: `modal-${myId}` }, `Modal ${myId}`);
        }, "Modal");

        const App = createComponent(() => Show(isOpen, () => Modal()), "ShowApp");
        const cleanup = mount(App, container);

        expect(container.querySelector("#modal-1")).not.toBeNull();

        // Close -> modal-1 begins exiting
        isOpen(false);
        expect(events).toEqual(["mount:1", "before:1"]);
        expect(container.querySelector("#modal-1")).not.toBeNull();

        // Re-open BEFORE modal-1's exit finishes (`Modal()` evaluates for new branch, then modal-1 is force-aborted before modal-2 mounts)
        isOpen(true);

        expect(events).toEqual(["mount:1", "before:1", "mount:2", "abort:1", "unmounted:1"]);
        expect(container.querySelectorAll(".modal-card")).toHaveLength(1);
        expect(container.querySelector("#modal-2")).not.toBeNull();

        exitDeferreds[0].resolve();
        await flushMicrotasks();
        expect(container.querySelectorAll(".modal-card")).toHaveLength(1);

        cleanup();
      });

      it("handles Switch sequential exit-then-enter and rapid switching cleanly", async () => {
        const tab = createValue<"a" | "b" | "c">("a");
        const exitMap = new Map<string, ReturnType<typeof createDeferred>>();
        const events: string[] = [];

        const makePanel = (key: string) =>
          createComponent(() => {
            events.push(`create:${key}`);
            onBeforeUnmount((signal) => {
              const d = createDeferred();
              exitMap.set(key, d);
              events.push(`before:${key}`);
              signal.addEventListener("abort", () => events.push(`abort:${key}`), { once: true });
              return d.promise;
            });
            onUnmounted(() => events.push(`unmounted:${key}`));
            return $div({ id: `panel-${key}` }, `Panel ${key}`);
          }, `Panel_${key}`);

        const App = createComponent(
          () =>
            Switch(tab, {
              a: () => makePanel("a")(),
              b: () => makePanel("b")(),
              c: () => makePanel("c")(),
            }),
          "SwitchApp",
        );

        const cleanup = mount(App, container);
        expect(container.querySelector("#panel-a")).not.toBeNull();

        // Switch a -> b: a exits while b waits
        tab("b");
        expect(container.querySelector("#panel-a")).not.toBeNull();
        expect(container.querySelector("#panel-b")).toBeNull();

        exitMap.get("a")!.resolve();
        await flushMicrotasks();
        expect(container.querySelector("#panel-a")).toBeNull();
        expect(container.querySelector("#panel-b")).not.toBeNull();

        // Rapid switch b -> c -> a while b is still exiting
        tab("c");
        expect(container.querySelector("#panel-b")).not.toBeNull();
        expect(container.querySelector("#panel-c")).toBeNull();

        tab("a");
        // Superseded pending branch `c` is cleaned up, `b` is force-aborted, `a` mounts synchronously
        expect(events).toContain("abort:b");
        expect(events).toContain("unmounted:b");
        expect(events).toContain("unmounted:c");
        expect(container.querySelector("#panel-b")).toBeNull();
        expect(container.querySelector("#panel-c")).toBeNull();
        expect(container.querySelector("#panel-a")).not.toBeNull();

        cleanup();
      });

      it("defers deleted List item DOM removal until its exit Promise settles", async () => {
        const items = createValue([
          { id: 1, label: "One" },
          { id: 2, label: "Two" },
        ]);
        const exitMap = new Map<number, ReturnType<typeof createDeferred>>();
        const unmountedIds: number[] = [];

        const App = createComponent(
          () =>
            $ul(
              {},
              List(
                items,
                (item) => item.id,
                (itemVal) => {
                  const id = itemVal().id;
                  onBeforeUnmount(() => {
                    const d = createDeferred();
                    exitMap.set(id, d);
                    return d.promise;
                  });
                  onUnmounted(() => {
                    unmountedIds.push(id);
                  });
                  return $li(
                    { id: `list-item-${id}` },
                    itemVal.as((v) => v.label),
                  );
                },
              ),
            ),
          "ListExitApp",
        );

        const cleanup = mount(App, container);
        expect(container.querySelectorAll("li")).toHaveLength(2);

        // Delete item 1 and add item 3
        items([
          { id: 2, label: "Two" },
          { id: 3, label: "Three" },
        ]);

        // Item 1 remains in DOM while exiting alongside item 2 and item 3
        expect(container.querySelector("#list-item-1")).not.toBeNull();
        expect(container.querySelector("#list-item-2")).not.toBeNull();
        expect(container.querySelector("#list-item-3")).not.toBeNull();
        expect(unmountedIds).toEqual([]);

        exitMap.get(1)!.resolve();
        await flushMicrotasks();

        expect(container.querySelector("#list-item-1")).toBeNull();
        expect(container.querySelector("#list-item-2")).not.toBeNull();
        expect(container.querySelector("#list-item-3")).not.toBeNull();
        expect(unmountedIds).toEqual([1]);

        cleanup();
      });

      it("preserves exiting List item DOM position in place during animation (middle and end deletions)", async () => {
        const items = createValue([
          { id: 1, label: "One" },
          { id: 2, label: "Two" },
          { id: 3, label: "Three" },
        ]);
        const exitMap = new Map<number, ReturnType<typeof createDeferred>>();

        const App = createComponent(
          () =>
            $ul(
              {},
              List(
                items,
                (item) => item.id,
                (itemVal) => {
                  const id = itemVal().id;
                  onBeforeUnmount(() => {
                    const d = createDeferred();
                    exitMap.set(id, d);
                    return d.promise;
                  });
                  return $li(
                    { id: `ordered-item-${id}` },
                    itemVal.as((v) => v.label),
                  );
                },
              ),
            ),
          "ListOrderExitApp",
        );

        const cleanup = mount(App, container);
        const getIds = () => Array.from(container.querySelectorAll("li")).map((el) => el.id);
        expect(getIds()).toEqual(["ordered-item-1", "ordered-item-2", "ordered-item-3"]);

        // Delete middle item (2) -> must remain between 1 and 3 while exiting
        items([
          { id: 1, label: "One" },
          { id: 3, label: "Three" },
        ]);
        expect(getIds()).toEqual(["ordered-item-1", "ordered-item-2", "ordered-item-3"]);

        // Delete last item (3) while item (2) is still exiting -> order stays [1, 2, 3]
        items([{ id: 1, label: "One" }]);
        expect(getIds()).toEqual(["ordered-item-1", "ordered-item-2", "ordered-item-3"]);

        exitMap.get(2)!.resolve();
        await flushMicrotasks();
        expect(getIds()).toEqual(["ordered-item-1", "ordered-item-3"]);

        exitMap.get(3)!.resolve();
        await flushMicrotasks();
        expect(getIds()).toEqual(["ordered-item-1"]);

        cleanup();
      });

      it("delays Portal child removal from target until exit Promise resolves", async () => {
        const portalHost = getDocument().createElement("div");
        portalHost.id = "portal-host";
        getDocument().body.appendChild(portalHost);

        try {
          const isOpen = createValue(true);
          const deferred = createDeferred();
          const unmountedSpy = vi.fn();

          const ModalContent = createComponent(() => {
            onBeforeUnmount(() => deferred.promise);
            onUnmounted(unmountedSpy);
            return $div({ id: "portaled-modal" }, "Portaled");
          }, "PortaledModal");

          const App = createComponent(() => Show(isOpen, () => Portal(portalHost, ModalContent)), "PortalExitApp");
          const cleanup = mount(App, container);

          expect(portalHost.querySelector("#portaled-modal")).not.toBeNull();

          isOpen(false);
          expect(portalHost.querySelector("#portaled-modal")).not.toBeNull();
          expect(unmountedSpy).not.toHaveBeenCalled();

          deferred.resolve();
          await flushMicrotasks();

          expect(portalHost.querySelector("#portaled-modal")).toBeNull();
          expect(unmountedSpy).toHaveBeenCalledTimes(1);

          cleanup();
        } finally {
          portalHost.remove();
        }
      });

      it("waitForAnimations handles missing animations, active animations, and AbortSignal cancellation", async () => {
        const el = $("div", {}) as HTMLDivElement;

        // Without getAnimations / empty animations -> returns undefined synchronously
        expect(waitForAnimations(null)).toBeUndefined();
        expect(waitForAnimations(el)).toBeUndefined();

        el.getAnimations = vi.fn(() => []);
        expect(waitForAnimations(el)).toBeUndefined();

        // With running animation -> awaits .finished
        const deferred = createDeferred();
        const cancelSpy = vi.fn();
        el.getAnimations = vi.fn(() => [{ finished: deferred.promise, cancel: cancelSpy } as unknown as Animation]);

        const controller = new AbortController();
        const waitPromise = waitForAnimations(el, { signal: controller.signal, subtree: true });
        expect(waitPromise).toBeInstanceOf(Promise);
        expect(el.getAnimations).toHaveBeenCalledWith({ subtree: true });

        let resolved = false;
        void waitPromise!.then(() => {
          resolved = true;
        });

        await flushMicrotasks();
        expect(resolved).toBe(false);

        // Aborting cancels animation and resolves immediately
        controller.abort();
        expect(cancelSpy).toHaveBeenCalledTimes(1);
        await waitPromise;
        expect(resolved).toBe(true);
      });
    });
  }
});
