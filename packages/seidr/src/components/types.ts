import type { SeidrComponent } from "../component/types.js";
import type { CleanupFunction } from "../types.js";

/**
 * Start or cancel Transitions.
 */
export interface ListExits {
  nodes(component: SeidrComponent): ChildNode[];
  start(component: SeidrComponent, remove: CleanupFunction): boolean | undefined;
  cancel(component: SeidrComponent): void;
}
