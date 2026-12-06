import { isFn } from "@fimbul-works/hvat";
import { getComponentScope } from "../component/component-scope.js";
import type { BeforeUnmountFunction } from "../component/types.js";
import { SeidrError } from "../types.js";

/**
 * Register a component lifecycle hook that is called before the component unmounts.
 * Returning a Promise defers DOM removal and `onUnmounted` callbacks until it settles,
 * unless the unmount is forced (e.g. parent force-unmount or rapid branch replacement).
 *
 * Skipped during Server-Side Rendering.
 *
 * @param {BeforeUnmountFunction} callback - Callback receiving an `AbortSignal`, returning `void` or `Promise<void>`
 * @throws {SeidrError} if called outside of component hierarchy or with a non-function callback
 */
export function onBeforeUnmount(callback: BeforeUnmountFunction) {
  if (!isFn(callback)) {
    if (process.env.NODE_ENV !== "production") {
      throw new SeidrError("onBeforeUnmount callback is not a function");
    }
    return;
  }

  const component = getComponentScope();
  if (!component) {
    if (process.env.VITEST) {
      console.warn("[seidr:error] onBeforeUnmount called outside of component");
      return;
    }
    if (process.env.NODE_ENV !== "production") {
      throw new SeidrError("onBeforeUnmount called outside of component");
    }
    return;
  }

  component.onBeforeUnmount(callback);
}
