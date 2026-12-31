import { isComponent } from "../component/type-guards.js";
import type { SeidrComponentFactoryOrFunction } from "../component/types.js";
import type { SeidrChild } from "../element/types.js";
import { onUnmounted } from "../hooks/on-unmounted.js";
import type { DerivedValue, ObservableValue } from "../observable/types.js";
import { createValue } from "../observable/value.js";
import { Show } from "./show.js";
import { cancel, start } from "./transition-utils.js";

/**
 * Experimental conditional branch. Style its root elements with [data-exiting]
 * to delay removal until their CSS animations and transitions settle.
 * Reopening during exit retains the original branch. Parent teardown is immediate.
 */
export function Transition(
  when: ObservableValue<boolean>,
  render: SeidrComponentFactoryOrFunction,
): DerivedValue<SeidrChild | null> {
  const present = createValue(false, { hydrate: false });
  const branch = Show(present, render, undefined, "Transition");

  // Subscribe before the first render, even when initially open. On reopen
  // cancel must remove inert before the branch's focus handlers run.
  when.bind((open) => {
    const current = branch();
    if (isComponent(current)) {
      if (open) {
        cancel(current);
      } else if (start(current, () => present(false))) {
        return;
      }
    }
    present(open);
  });

  onUnmounted(() => {
    const current = branch();
    if (isComponent(current)) {
      cancel(current);
    }
    branch.destroy();
    present.destroy();
  });

  return branch;
}
