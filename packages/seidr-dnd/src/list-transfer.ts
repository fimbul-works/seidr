import { getComponentScope, onMounted, type SeidrComponent, SeidrError, type Value } from "@fimbul-works/seidr";
import type { ListTransfer } from "./types.js";

/**
 * Share live, single-root components across mounted Lists.
 * Call slot() from each List's row factory with a host that renders the supplied child.
 * Keys must be unique across the group. Use move() with the Lists' writable source Values to commit a drop.
 * @param getKey - Return the stable key for an item.
 * @param renderItem - Create the item's live, single-root component.
 * @returns A coordinator that renders transfer slots and commits moves. Factory creation is non-throwing.
 */
export const createListTransfer = <T, Key extends string | number>(
  getKey: (item: T) => Key,
  renderItem: (item: T) => SeidrComponent,
): ListTransfer<T, Key> => {
  const items = new Map<Key, SeidrComponent>();
  const moving = new Set<Key>();

  /**
   * Create a slot that renders a new component or adopts an existing component during a move.
   * @param value - Current item value supplied by List.
   * @param renderHost - Create the host, rendering the supplied child when present.
   * @returns The row host element.
   * @throws SeidrError if the owning component scope is missing or the key is already registered outside a move.
   * @throws Propagates errors from the key function or render callbacks.
   */
  const slot = (value: Value<T>, renderHost: (child?: SeidrComponent) => HTMLElement): HTMLElement => {
    const owner = getComponentScope();
    if (!owner) throw new SeidrError("A transfer slot must be rendered inside a List item");

    const item = value();
    const key = getKey(item);
    const existing = items.get(key);
    if (!existing) {
      const component = renderItem(item);
      items.set(key, component);
      component.onUnmounted(() => items.delete(key));
      return renderHost(component);
    }

    if (!moving.has(key)) throw new SeidrError(`Duplicate transfer item key: ${key}`);

    const host = renderHost();
    onMounted(() => {
      existing.parent?.removeChild(existing);
      host.append(...existing.nodes);
      owner.addChild(existing);
    });
    return host;
  };

  /**
   * Insert the current item into the destination, adopt its component, then remove the source entry.
   * @param key - Stable key of the mounted item.
   * @param source - Writable value for the source List.
   * @param destination - Writable value for the receiving List.
   * @param to - Zero-based insertion index. Defaults to the destination length.
   * @returns True on commit, or false for an invalid move or a destination that cannot adopt the component.
   * @throws Propagates errors from the key function or synchronous application updates.
   */
  const move = (key: Key, source: Value<T[]>, destination: Value<T[]>, to = destination().length): boolean => {
    if (!Number.isInteger(to) || to < 0 || to > destination().length) return false;
    if (source === destination || moving.has(key) || destination().some((item) => getKey(item) === key)) return false;

    const component = items.get(key);
    const owner = component?.parent;
    const sourceItems = source();
    const index = sourceItems.findIndex((item) => getKey(item) === key);
    if (index < 0 || !component?.isMounted || !owner) return false;

    const item = sourceItems[index];
    moving.add(key);
    try {
      // The new host must mount and adopt the item before its old host can unmount.
      destination((list) => [...list.slice(0, to), item, ...list.slice(to)]);
      if (component.parent === owner) {
        destination((list) => list.filter((entry) => getKey(entry) !== key));
        return false;
      }
      source((list) => list.filter((entry) => getKey(entry) !== key));
      return true;
    } finally {
      moving.delete(key);
    }
  };

  return { slot, move };
};
