import {
  type CleanupFunction,
  createRef,
  createValue,
  type DerivedValue,
  getComponentScope,
  inClient,
  isObservable,
  type ObservableValue,
  onUnmounted,
  type ReactiveValue,
  type Ref,
  unwrapValue,
  useId,
  type Value,
} from "@fimbul-works/seidr";
import { usePopper } from "../popper/use-popper.js";
import { createControlledValue } from "../utils/controlled.js";
import { createDisclosureState } from "../utils/disclosure.js";
import { containsComposed, getEventTarget } from "../utils/dom.js";
import { focusWithoutScrolling } from "../utils/focus-without-scrolling.js";
import { combineReactive, deriveId, mapReactive } from "../utils/reactive.js";
import type {
  MenuItemRegistration,
  UseMenuOptions,
  UseMenuRadioGroupOptions,
  UseMenuRadioGroupResult,
  UseMenuResult,
} from "./types.js";
import { isUndef } from "@fimbul-works/hvat";

const createSlotIdRegistrar =
  (target: Value<string | undefined>) =>
  (newId: ReactiveValue<string>): CleanupFunction => {
    if (newId === target) {
      return () => {};
    }
    if (isObservable<string>(newId)) {
      const unbind = newId.bind((val) => {
        target(val);
      });
      return () => {
        unbind();
        target(undefined);
      };
    }
    target(newId);
    return () => {
      if (target() === newId) {
        target(undefined);
      }
    };
  };

/**
 * Headless hook managing state, accessibility attributes, keyboard navigation,
 * typeahead, and Popper positioning for an accessible WAI-ARIA Menu.
 */
export function useMenu(options: UseMenuOptions = {}): UseMenuResult {
  const id: ReactiveValue<string> = options.id ?? useId("Menu");
  const modal: ReactiveValue<boolean> = !isUndef(options.modal) ? mapReactive(options.modal, Boolean) : true;
  const preventScroll: ReactiveValue<boolean> = !isUndef(options.preventScroll)
    ? mapReactive(options.preventScroll, Boolean)
    : false;
  const forceMount: ReactiveValue<boolean> = !isUndef(options.forceMount)
    ? mapReactive(options.forceMount, Boolean)
    : false;
  const loop: ReactiveValue<boolean> = !isUndef(options.loop) ? mapReactive(options.loop, Boolean) : true;
  const closeOnSelect = options.closeOnSelect ?? true;
  const parentMenu = options.parentMenu ?? null;

  const defaultTriggerId = deriveId(id, "trigger");
  const defaultContentId = deriveId(id, "content");

  const registeredTriggerId = createValue<string | undefined>(undefined, { hydrate: false });
  const registeredContentId = createValue<string | undefined>(undefined, { hydrate: false });

  const registerTriggerId = createSlotIdRegistrar(registeredTriggerId);
  const registerContentId = createSlotIdRegistrar(registeredContentId);

  const triggerId: ObservableValue<string> = combineReactive(
    [registeredTriggerId, defaultTriggerId],
    () => registeredTriggerId() ?? unwrapValue(defaultTriggerId),
  ) as ObservableValue<string>;

  const contentId: ObservableValue<string> = combineReactive(
    [registeredContentId, defaultContentId],
    () => registeredContentId() ?? unwrapValue(defaultContentId),
  ) as ObservableValue<string>;

  const disclosure = createDisclosureState({
    open: options.open,
    defaultOpen: options.defaultOpen ?? false,
    onOpenChange: options.onOpenChange,
  });

  const triggerRef: Ref<HTMLElement> = createRef<HTMLElement>();
  const contentRef: Ref<HTMLElement> = createRef<HTMLElement>();

  // Popper positioning
  const popper = usePopper({
    anchorRef: triggerRef,
    contentRef,
    placement: options.placement ?? (parentMenu ? "right-start" : "bottom-start"),
    flip: true,
    gutter: 4,
    getAnchorRect: options.getAnchorRect,
  });

  const highlightedValue: Value<string | null> = createValue<string | null>(null, { hydrate: false });

  // Item registry
  const items = new Map<string, MenuItemRegistration>();
  const itemOrder: string[] = [];

  // Child submenus registry
  const submenus = new Set<UseMenuResult>();

  // Tracked client timers
  let typeaheadBuffer = "";
  let typeaheadTimeout: ReturnType<typeof setTimeout> | undefined;
  let openHighlightTimer: ReturnType<typeof setTimeout> | undefined;

  const clearTypeaheadTimer = () => {
    if (!isUndef(typeaheadTimeout)) {
      clearTimeout(typeaheadTimeout);
      typeaheadTimeout = undefined;
    }
  };

  const clearOpenHighlightTimer = () => {
    if (!isUndef(openHighlightTimer)) {
      clearTimeout(openHighlightTimer);
      openHighlightTimer = undefined;
    }
  };

  const registerItem = (data: MenuItemRegistration): CleanupFunction => {
    items.set(data.value, data);
    if (!itemOrder.includes(data.value)) {
      itemOrder.push(data.value);
    }

    return () => {
      items.delete(data.value);
      const idx = itemOrder.indexOf(data.value);
      if (idx !== -1) {
        itemOrder.splice(idx, 1);
      }
      if (highlightedValue() === data.value) {
        highlightedValue(null);
      }
    };
  };

  const registerSubmenu = (child: UseMenuResult): CleanupFunction => {
    submenus.add(child);
    return () => {
      submenus.delete(child);
    };
  };

  const highlightItem = (val: string | null) => {
    highlightedValue(val);
    if (val) {
      const reg = items.get(val);
      const el = reg?.getElement();
      if (el) {
        focusWithoutScrolling(el);
      }
    }
  };

  // Helper to find enabled items in DOM order
  const getEnabledItems = (): MenuItemRegistration[] => {
    const list: MenuItemRegistration[] = [];
    for (const key of itemOrder) {
      const item = items.get(key);
      if (item && !item.isDisabled()) {
        list.push(item);
      }
    }
    list.sort((a, b) => {
      const elA = a.getElement();
      const elB = b.getElement();
      if (!elA || !elB || elA === elB) return 0;
      const pos = elA.compareDocumentPosition(elB);
      if (pos & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
      if (pos & Node.DOCUMENT_POSITION_PRECEDING) return 1;
      return 0;
    });
    return list;
  };

  const moveHighlight = (direction: "next" | "prev" | "first" | "last") => {
    const enabled = getEnabledItems();
    if (enabled.length === 0) return;

    const shouldLoop = Boolean(unwrapValue(loop));
    const currentKey = highlightedValue();
    const currentIndex = currentKey ? enabled.findIndex((i) => i.value === currentKey) : -1;

    let targetIndex = 0;
    if (direction === "first") {
      targetIndex = 0;
    } else if (direction === "last") {
      targetIndex = enabled.length - 1;
    } else if (direction === "next") {
      if (currentIndex === -1) {
        targetIndex = 0;
      } else if (currentIndex < enabled.length - 1) {
        targetIndex = currentIndex + 1;
      } else if (shouldLoop) {
        targetIndex = 0;
      } else {
        targetIndex = currentIndex;
      }
    } else if (direction === "prev") {
      if (currentIndex === -1) {
        targetIndex = enabled.length - 1;
      } else if (currentIndex > 0) {
        targetIndex = currentIndex - 1;
      } else if (shouldLoop) {
        targetIndex = enabled.length - 1;
      } else {
        targetIndex = currentIndex;
      }
    }

    const target = enabled[targetIndex];
    if (target) {
      highlightItem(target.value);
    }
  };

  const focusItem = (target: "first" | "last") => {
    clearOpenHighlightTimer();
    const enabled = getEnabledItems();
    if (disclosure.isOpen() && enabled.length > 0) {
      moveHighlight(target);
      return;
    }
    inClient(() => {
      openHighlightTimer = setTimeout(() => {
        openHighlightTimer = undefined;
        if (disclosure.isOpen()) {
          moveHighlight(target);
        }
      }, 0);
    });
  };

  const openMenu = () => {
    disclosure.open();
    inClient(() => {
      popper.updatePosition();
    });
  };

  const closeMenu = (recursively = false) => {
    clearOpenHighlightTimer();
    disclosure.close();
    highlightedValue(null);
    for (const sub of submenus) {
      sub.close(false);
    }
    if (recursively && parentMenu) {
      parentMenu.close(true);
    }
  };

  const toggleMenu = () => {
    if (disclosure.isOpen()) {
      closeMenu(false);
    } else {
      openMenu();
    }
  };

  // Sync external controlled open changes
  disclosure.isOpen.watch((open) => {
    if (!open) {
      clearOpenHighlightTimer();
      highlightedValue(null);
      for (const sub of submenus) {
        sub.close(false);
      }
    } else {
      inClient(() => {
        popper.updatePosition();
      });
    }
  });

  const handleTypeahead = (char: string) => {
    if (char.length !== 1) return;

    typeaheadBuffer += char.toLowerCase();
    inClient(() => {
      clearTypeaheadTimer();
      typeaheadTimeout = setTimeout(() => {
        typeaheadTimeout = undefined;
        typeaheadBuffer = "";
      }, 500);
    });

    const enabled = getEnabledItems();
    if (enabled.length === 0) return;

    const currentKey = highlightedValue();
    const currentIndex = currentKey ? enabled.findIndex((i) => i.value === currentKey) : -1;

    // Search wrap-around starting from next item
    const orderedSearch = [...enabled.slice(currentIndex + 1), ...enabled.slice(0, Math.max(0, currentIndex + 1))];

    const match = orderedSearch.find((item) => {
      const text = item.getTextValue().trim().toLowerCase();
      return text.startsWith(typeaheadBuffer);
    });

    if (match) {
      highlightItem(match.value);
    }
  };

  // Root menu reference (topmost menu in hierarchy)
  let rootMenuRef: UseMenuResult | null = null;

  const result: UseMenuResult = {
    id,
    triggerId,
    contentId,
    registeredTriggerId,
    registeredContentId,
    registerTriggerId,
    registerContentId,
    isOpen: disclosure.isOpen,
    dataset: disclosure.dataset,
    open: openMenu,
    close: closeMenu,
    toggle: toggleMenu,
    triggerRef,
    contentRef,
    popper,
    highlightedValue,
    highlightItem,
    focusItem,
    registerItem,
    registerSubmenu,
    handleTriggerClick: (e: MouseEvent) => {
      e.preventDefault();
      toggleMenu();
    },
    handleTriggerKeyDown: (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
        e.preventDefault();
        openMenu();
        focusItem("first");
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        openMenu();
        focusItem("last");
      }
    },
    handleContentKeyDown: (e: KeyboardEvent) => {
      const currentTarget = e.currentTarget as Node | null;
      const eventTarget = getEventTarget(e) ?? (e.target as Node | null);
      if (currentTarget && eventTarget && !containsComposed(currentTarget, eventTarget)) {
        return;
      }

      // Ignore events that originated inside a nested submenu's content panel
      if (eventTarget) {
        for (const sub of submenus) {
          const subContent = sub.contentRef();
          if (subContent && containsComposed(subContent, eventTarget)) {
            return;
          }
        }
      }

      if (e.key === "ArrowDown") {
        e.preventDefault();
        e.stopPropagation();
        moveHighlight("next");
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        e.stopPropagation();
        moveHighlight("prev");
      } else if (e.key === "Home") {
        e.preventDefault();
        e.stopPropagation();
        moveHighlight("first");
      } else if (e.key === "End") {
        e.preventDefault();
        e.stopPropagation();
        moveHighlight("last");
      } else if (e.key === "ArrowRight") {
        const currentKey = highlightedValue();
        if (currentKey) {
          const item = items.get(currentKey);
          if (item?.isSubmenuTrigger && item.openSubmenu) {
            e.preventDefault();
            e.stopPropagation();
            item.openSubmenu();
          }
        }
      } else if (e.key === "ArrowLeft") {
        if (parentMenu) {
          e.preventDefault();
          e.stopPropagation();
          closeMenu(false);
          const parentTrigger = triggerRef();
          if (parentTrigger) {
            focusWithoutScrolling(parentTrigger);
          }
        }
      } else if (e.key === "Enter" || e.key === " ") {
        const currentKey = highlightedValue();
        if (currentKey) {
          const item = items.get(currentKey);
          if (item && !item.isDisabled()) {
            e.preventDefault();
            e.stopPropagation();
            if (item.isSubmenuTrigger && item.openSubmenu) {
              item.openSubmenu();
            } else if (item.select) {
              item.select();
            }
          }
        }
      } else if (e.key === "Tab") {
        e.preventDefault();
      } else if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        const rootTrigger = result.rootMenu.triggerRef();
        closeMenu(true);
        if (rootTrigger) {
          focusWithoutScrolling(rootTrigger);
        }
      } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.stopPropagation();
        handleTypeahead(e.key);
      }
    },
    modal,
    preventScroll,
    forceMount,
    closeOnSelect,
    portal: options.portal ?? parentMenu?.portal,
    portalTarget: options.portalTarget ?? parentMenu?.portalTarget,
    containsNode: (target: Node): boolean => {
      const trigger = triggerRef();
      if (containsComposed(trigger, target)) return true;
      const content = contentRef();
      if (containsComposed(content, target)) return true;
      for (const sub of submenus) {
        if (sub.containsNode(target)) return true;
      }
      return false;
    },
    loop,
    parentMenu,
    get rootMenu() {
      if (!rootMenuRef) {
        let curr: UseMenuResult = result;
        while (curr.parentMenu) {
          curr = curr.parentMenu;
        }
        rootMenuRef = curr;
      }
      return rootMenuRef;
    },
  };

  if (getComponentScope()) {
    onUnmounted(() => {
      clearTypeaheadTimer();
      clearOpenHighlightTimer();
    });

    if (parentMenu) {
      onUnmounted(parentMenu.registerSubmenu(result));
    }
  } else if (parentMenu) {
    parentMenu.registerSubmenu(result);
  }

  return result;
}

/**
 * Headless helper managing single-selection radio state within a Menu.
 */
export function useMenuRadioGroup(options: UseMenuRadioGroupOptions = {}): UseMenuRadioGroupResult {
  const isDisabled: ReactiveValue<boolean> = isUndef(options.disabled) ? false : mapReactive(options.disabled, Boolean);

  const valueControl = createControlledValue<string>({
    value: options.value,
    defaultValue: options.defaultValue ?? "",
    onChange: options.onChange,
    isBlocked: () => Boolean(unwrapValue(isDisabled)),
  });

  const value: ObservableValue<string> = isObservable<string>(valueControl.value)
    ? valueControl.value
    : createValue<string>(valueControl.value, { hydrate: false, readOnly: true });

  const setSelectedValue = (newVal: string) => {
    valueControl.setValue(newVal);
  };

  const isSelected = (val: string): DerivedValue<boolean> => value.as((curr) => curr === val);

  return {
    value,
    setSelectedValue,
    isSelected,
    isDisabled,
  };
}
