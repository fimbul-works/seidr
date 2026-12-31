import { getAppState } from "../app-state/get-app-state.js";
import type { SeidrComponent } from "../component/types.js";
import { isElementNode } from "../dom/type-guards.js";
import type { CleanupFunction } from "../types.js";
import { inClient } from "../util/environment/in-client.js";

// A running animation can be paused or moved to an inactive timeline.
const MAX_EXIT_MS = 5000;

const getExitTransitionDataKey = (component: SeidrComponent) => `seidr.exit.${component.id}`;

// A reactive child can replace its roots without changing the enclosing
// component's original node array. Its boundary markers remain stable.
export function getTransitionNodes({ nodes }: SeidrComponent): ChildNode[] {
  const first = nodes[0];
  const last = nodes[nodes.length - 1];
  if (nodes.length < 2 || !first.parentNode || first.parentNode !== last.parentNode) return nodes;

  const current = [first];
  for (let node = first.nextSibling; node; node = node.nextSibling) {
    current.push(node);
    if (node === last) return current;
  }
  return nodes;
}

/**
 * Start exit transition for a component.
 * @param component - component to start an exit transition.
 * @param done - Callback to invoke once the exit transition finishes.
 */
export function start(component: SeidrComponent, done: CleanupFunction) {
  return inClient(() => {
    const app = getAppState();
    const key = getExitTransitionDataKey(component);
    if (app.hasData(key)) {
      return true;
    }

    // Batch reads around the style change. Ignore animations already in progress.
    const roots = getTransitionNodes(component).filter(
      (node): node is Element => isElementNode(node) && node.isConnected,
    );
    const animations = () => roots.flatMap((el) => el.getAnimations?.() ?? []);
    const before = new Set(animations());
    const interactive = roots.filter((el) => !el.hasAttribute("inert"));

    roots.forEach((el) => el.setAttribute("data-exiting", ""));
    interactive.forEach((el) => el.setAttribute("inert", ""));

    const restore = () => {
      roots.forEach((el) => el.removeAttribute("data-exiting"));
      interactive.forEach((el) => el.removeAttribute("inert"));
    };

    const pending = animations().filter(
      (a) => !before.has(a) && a.playState === "running" && a.effect?.getComputedTiming().endTime !== Infinity,
    );

    if (!pending.length) {
      restore();
      return;
    }

    // Each close owns its completion. A cancelled exit cannot finish a later one.
    const finish = () => {
      if (app.getData(key) !== stop) {
        return;
      }
      stop();
      done();
    };

    const timer = setTimeout(finish, MAX_EXIT_MS);
    const stop = () => {
      clearTimeout(timer);
      app.deleteData(key);
      restore();
    };

    app.setData(key, stop);
    void Promise.allSettled(pending.map((a) => a.finished)).then(finish);
    return true;
  });
}

/**
 * Cancel exit transition for a component.
 *
 * @param component - Component which exit transition should be cancelled.
 */
export const cancel = (component: SeidrComponent) =>
  getAppState().getData<CleanupFunction>(getExitTransitionDataKey(component))?.();
