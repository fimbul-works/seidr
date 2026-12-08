import { createRef, getComponentScope, isClient, onUnmounted, type Ref } from "@fimbul-works/seidr";
import type { InternalFieldStore } from "../types.js";
import { syncElementDom } from "./sync-element-dom.js";

/**
 * Creates a fresh `Ref<E>` registering/unregistering a DOM node on `fieldStore.elements`
 * and syncing native element values upon client mount.
 *
 * @template {HTMLElement} [E=HTMLElement]
 * @param {InternalFieldStore<unknown>} fieldStore - Target field store
 * @returns {Ref<E>} Element ref bound to `fieldStore`
 */
export const createFieldElementRef = <E extends HTMLElement = HTMLElement>(
  fieldStore: InternalFieldStore<unknown>,
): Ref<E> => {
  const ref = createRef<E>();
  let current: E | null = null;

  const detachCurrent = () => {
    if (current) {
      fieldStore.elements = fieldStore.elements.filter((item) => item !== current);
      current = null;
    }
  };

  ref.watch((raw) => {
    const el = raw as E | null;
    if (current && current !== el) {
      fieldStore.elements = fieldStore.elements.filter((item) => item !== current);
    }
    current = el;
    if (el) {
      if (!fieldStore.elements.includes(el)) {
        fieldStore.elements.push(el);
      }
      if (isClient()) {
        syncElementDom(el, fieldStore.state().value);
      }
    }
  });

  if (getComponentScope()) {
    onUnmounted(detachCurrent);
  }

  return ref;
};
