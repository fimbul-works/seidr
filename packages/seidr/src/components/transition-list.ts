import { createList } from "./list.js";
import { cancel, getTransitionNodes, start } from "./transition-utils.js";

/**
 * Keyed List with reversible CSS exits on the roots of removed rows.
 * Efficiently reconciles and reorders DOM nodes from a reactive array Value.
 *
 * @template T - List item type
 * @template {string | number} K - Unique key type
 *
 * @param {ObservableValue<T[]> | ObservableValue<readonly T[]>} observable - Array observable Value
 * @param {(item: T) => K} getKey - Unique key extractor
 * @param {SeidrComponentFactoryOrFunction<Value<T>>} factory - Item render factory receiving a reactive item Value
 * @param {string} [name="TransitionList"] - Component name
 * @returns {SeidrComponent} The List component
 */
export const TransitionList = /* @__PURE__ */ createList(
  { start, cancel, nodes: getTransitionNodes },
  "TransitionList",
);
