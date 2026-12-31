import { isArr } from "@fimbul-works/hvat";
import { getComponentScope, setComponentScope } from "../component/component-scope.js";
import { createComponent } from "../component/create-component.js";
import type { SeidrComponent, SeidrComponentFactoryOrFunction } from "../component/types.js";
import { getMarkerComments } from "../component/util/get-marker-comments.js";
import { wrapComponent } from "../component/wrap-component.js";
import { onUnmounted } from "../hooks/on-unmounted.js";
import type { ObservableValue, Value } from "../observable/types.js";
import { createValue } from "../observable/value.js";
import type { ListExits } from "./types.js";

/**
 * Shared keyed reconciliation for List and TransitionList.
 * @internal
 */
export const createList =
  (exits?: ListExits, defaultName?: string) =>
  <T, K extends string | number>(
    observable: ObservableValue<T[]> | ObservableValue<readonly T[]>,
    getKey: (item: T) => K,
    factory: SeidrComponentFactoryOrFunction<Value<T>>,
    name: string = defaultName ?? "List",
  ): SeidrComponent =>
    createComponent(() => {
      type ItemEntry = { itemValue: Value<T>; component: SeidrComponent };

      const listComponent = getComponentScope()!;
      const itemMap = new Map<K, ItemEntry>();
      const itemComponent = wrapComponent(factory, `${name}Item`);

      const renderItem = (item: T, key = getKey(item)): ItemEntry => {
        const prevScope = getComponentScope();
        setComponentScope(listComponent);
        try {
          const itemValue = createValue(item, { hydrate: false });
          const entry = { itemValue, component: itemComponent(itemValue, key) };
          itemMap.set(key, entry);
          return entry;
        } finally {
          setComponentScope(prevScope);
        }
      };

      const remove = (key: K, entry: ItemEntry) => {
        itemMap.delete(key);
        entry.component.unmount();
        entry.itemValue.destroy();
      };

      const [startMarker, endMarker] = getMarkerComments(listComponent)!;
      const renderNodes = (items: readonly T[]) => [
        startMarker,
        ...items.flatMap((item) => renderItem(item).component.nodes),
        endMarker,
      ];
      const initialNodes = renderNodes(observable() ?? []);

      observable.watch((items) => {
        if (!isArr(items)) return;
        const parent = endMarker.parentNode;
        if (!parent) {
          // Updates before insertion must replace the nodes mount() will append.
          itemMap.forEach((entry, key) => {
            exits?.cancel(entry.component);
            remove(key, entry);
          });
          listComponent.nodes = renderNodes(items);
          return;
        }

        const newKeys = new Set(items.map(getKey));

        // Keep exiting rows in place, but skip them when comparing live neighbors.
        let leaving: Set<ChildNode> | undefined;
        for (const [key, entry] of itemMap) {
          if (newKeys.has(key)) {
            exits?.cancel(entry.component);
          } else if (exits?.start(entry.component, () => remove(key, entry))) {
            leaving ??= new Set();
            for (const node of exits.nodes(entry.component)) leaving.add(node);
          } else {
            remove(key, entry);
          }
        }

        // Insert or reorder items in reverse order before endMarker
        let currentAnchor: Node = endMarker;
        for (let i = items.length - 1; i >= 0; i--) {
          const item = items[i];
          const key = getKey(item);
          let entry = itemMap.get(key);

          if (!entry) {
            entry = renderItem(item, key);
          } else {
            entry.itemValue(item);
          }

          const { nodes } = entry.component;
          let previous = currentAnchor.previousSibling;
          while (previous && leaving?.has(previous)) previous = previous.previousSibling;
          if (nodes.at(-1) !== previous) {
            for (const node of exits?.nodes(entry.component) ?? nodes) {
              parent.insertBefore(node, currentAnchor);
            }
            if (parent.isConnected && !entry.component.isMounted) {
              entry.component.mount();
            }
          }

          currentAnchor = nodes[0];
        }
      });
      onUnmounted(() => {
        itemMap.forEach((entry) => {
          exits?.cancel(entry.component);
          entry.itemValue.destroy();
        });
        itemMap.clear();
      });

      return initialNodes;
    }, name)();

/**
 * Keyed list rendering component.
 * Efficiently reconciles and reorders DOM nodes from a reactive array Value.
 *
 * @template T - List item type
 * @template {string | number} K - Unique key type
 *
 * @param {ObservableValue<T[]> | ObservableValue<readonly T[]>} observable - Array observable Value
 * @param {(item: T) => K} getKey - Unique key extractor
 * @param {SeidrComponentFactoryOrFunction<Value<T>>} factory - Item render factory receiving a reactive item Value
 * @param {string} [name="List"] - Component name
 * @returns {SeidrComponent} The List component
 */
export const List = /* @__PURE__ */ createList();
