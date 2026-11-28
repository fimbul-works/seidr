import type { SeidrChild, SeidrElementTagNameMap } from "@fimbul-works/seidr";
import { createOverlayPortal } from "../utils/portal.js";
import { ToastList } from "./toast-list.js";
import { ToastRegionRoot } from "./toast-region-root.js";
import type { ToastListProps, ToastRegionInstance, ToastRegionRootProps, UseToastRegionOptions } from "./types.js";
import { useToastRegion } from "./use-toast-region.js";

/**
 * Creates a headless coordinator for a ToastRegion (Tier 2).
 * Returns pre-bound Portal, Region, and List subcomponents.
 */
export function createToastRegion(options: UseToastRegionOptions = {}): ToastRegionInstance {
  const instance = useToastRegion(options);
  const Portal = createOverlayPortal({ name: "ToastRegionPortal" });

  return {
    ...instance,
    Portal,
    Region: <T extends keyof SeidrElementTagNameMap = "div">(props?: ToastRegionRootProps<T>, children?: SeidrChild) =>
      ToastRegionRoot<T>({ instance, ...props } as ToastRegionRootProps<T>, children),
    List: <T extends keyof SeidrElementTagNameMap = "ol">(props?: ToastListProps<T>, children?: SeidrChild) =>
      ToastList<T>({ instance, ...props } as ToastListProps<T>, children),
  };
}
