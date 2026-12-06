import { isArr, isPromLike } from "@fimbul-works/hvat";
import { getComponentScope, setComponentScope } from "../component/component-scope.js";
import { createComponent } from "../component/create-component.js";
import type { SeidrComponent, SeidrComponentFactoryOrFunction } from "../component/types.js";
import { getMarkerComments } from "../component/util/get-marker-comments.js";
import { wrapComponent } from "../component/wrap-component.js";
import { normalizeChildNodes } from "../dom/append-child.js";
import { onUnmounted } from "../hooks/on-unmounted.js";
import type { Value } from "../observable/types.js";
import { createValue } from "../observable/value.js";

/**
 * Keyed list rendering component.
 * Efficiently reconciles and reorders DOM nodes from a reactive array Value.
 *
 * @template T - List item type
 * @template {string | number} K - Unique key type
 *
 * @param {Value<T[]>} observable - Array observable Value
 * @param {(item: T) => K} getKey - Unique key extractor
 * @param {SeidrComponentFactoryOrFunction<Value<T>>} factory - Item render factory receiving a reactive item Value
 * @param {string} [name="List"] - Component name
 * @returns {SeidrComponent} The List component
 */
export const List = <T, K extends string | number>(
  observable: Value<T[]> | Value<readonly T[]>,
  getKey: (item: T) => K,
  factory: SeidrComponentFactoryOrFunction<Value<T>>,
  name: string = "List",
): SeidrComponent =>
  createComponent(() => {
    type ItemEntry = { itemValue: Value<T>; component: SeidrComponent; nodes: ChildNode[] };

    const listComponent = getComponentScope()!;
    const itemMap = new Map<K, ItemEntry>();
    const exitingNodes = new Set<ChildNode>();
    const itemComponent = wrapComponent(factory, `${name}Item`);

    const renderItem = (item: T, key: K): ItemEntry => {
      const prevScope = getComponentScope();
      setComponentScope(listComponent);
      try {
        const itemValue = createValue(item, { hydrate: false });
        const component = itemComponent(itemValue, key);
        const nodes = normalizeChildNodes(component);
        return { itemValue, component, nodes };
      } finally {
        setComponentScope(prevScope);
      }
    };

    const items = observable() ?? [];
    const initialNodes: ChildNode[] = [];
    for (const item of items) {
      const key = getKey(item);
      const entry = renderItem(item, key);
      itemMap.set(key, entry);
      initialNodes.push(...entry.nodes);
    }

    const [startMarker, endMarker] = getMarkerComments(listComponent)!;

    const update = (newItems?: T[] | readonly T[]) => {
      if (!isArr(newItems)) {
        return;
      }

      const items = newItems;
      const parent = endMarker.parentNode;
      if (!parent) {
        // Not attached to DOM yet: update itemMap and initialNodes directly
        for (const [key, entry] of Array.from(itemMap.entries())) {
          entry.itemValue.destroy();
          itemMap.delete(key);
        }
        initialNodes.length = 0;
        for (const item of items) {
          const key = getKey(item);
          const entry = renderItem(item, key);
          itemMap.set(key, entry);
          initialNodes.push(...entry.nodes);
        }
        return;
      }

      const newKeys = new Set(items.map(getKey));

      // 1. Remove deleted items
      for (const [key, entry] of Array.from(itemMap.entries())) {
        if (!newKeys.has(key)) {
          itemMap.delete(key);
          const unmountRes = entry.component.unmount();
          if (isPromLike(unmountRes)) {
            for (const n of entry.nodes) {
              exitingNodes.add(n);
            }
            const finishExit = () => {
              for (const n of entry.nodes) {
                exitingNodes.delete(n);
              }
              entry.itemValue.destroy();
            };
            unmountRes.then(finishExit, finishExit);
          } else {
            entry.nodes.forEach((n) => n.remove());
            entry.itemValue.destroy();
          }
        }
      }

      // 2. Insert or reorder items in reverse order before endMarker
      let currentAnchor: Node = endMarker;
      for (let i = items.length - 1; i >= 0; i--) {
        const item = items[i];
        const key = getKey(item);
        let entry = itemMap.get(key);

        if (!entry) {
          entry = renderItem(item, key);
          itemMap.set(key, entry);
        } else {
          entry.itemValue(item);
        }

        let prev: ChildNode | null = currentAnchor.previousSibling;
        while (prev && exitingNodes.has(prev)) {
          prev = prev.previousSibling;
        }

        const lastNode = entry.nodes[entry.nodes.length - 1];
        if (lastNode && lastNode !== prev) {
          for (const node of entry.nodes) {
            parent.insertBefore(node, currentAnchor);
          }
          if (parent.isConnected && !entry.component.isMounted) {
            entry.component.mount();
          }
        }

        if (entry.nodes.length > 0) {
          currentAnchor = entry.nodes[0];
        }
      }
    };

    const cleanup = observable.watch(update);
    onUnmounted(() => {
      cleanup();
      itemMap.forEach((entry) => entry.itemValue.destroy());
      itemMap.clear();
      exitingNodes.clear();
    });

    return [startMarker, ...initialNodes, endMarker];
  }, name)();
