import { isUndef } from "@fimbul-works/hvat";
import {
  $,
  getAppState,
  isRef,
  isServer,
  isValue,
  onUnmounted,
  type ReactiveValue,
  type Ref,
  SeidrError,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_TOP_LAYER_ATTR, VISUALLY_HIDDEN_STYLES } from "../constants.js";
import { getOwnerDocument } from "../utils/dom.js";
import { focusWithoutScrolling } from "../utils/focus-without-scrolling.js";
import { getAllTabbableIn } from "../utils/tabbable.js";

export const AUTOFOCUS_ON_MOUNT_EVENT = "focusScope.autoFocusOnMount";
export const AUTOFOCUS_ON_UNMOUNT_EVENT = "focusScope.autoFocusOnUnmount";

const EVENT_OPTIONS = { bubbles: false, cancelable: true };

const FOCUS_SCOPE_STACK_KEY = "seidr-ui.focus-scope:stack";

export interface FocusScopeAPI {
  pause(): void;
  resume(): void;
}

export interface UseFocusScopeProps {
  /** Release the scope while its container remains mounted for an exit. */
  isDisabled?: ReactiveValue<boolean>;

  /**
   * Whether focus cannot escape the focus scope via keyboard,
   * pointer, or a programmatic focus.
   */
  trapFocus?: ReactiveValue<boolean>;

  /**
   * Event handler called when autofocusing on mount.
   * Can be prevented with event.preventDefault().
   */
  onMountAutoFocus?: (event: Event) => void;

  /**
   * Event handler called when autofocusing on unmount.
   * Can be prevented with event.preventDefault().
   */
  onUnmountAutoFocus?: (event: Event) => void;
}

interface FocusScopeStackState {
  stack: FocusScopeAPI[];
  active(): FocusScopeAPI | undefined;
  add(scope: FocusScopeAPI): void;
  remove(scope: FocusScopeAPI): void;
}

const getFocusScopeStack = (): FocusScopeStackState =>
  getAppState().getData<FocusScopeStackState>(FOCUS_SCOPE_STACK_KEY, {
    stack: [],
    active() {
      return this.stack[0];
    },
    add(scope: FocusScopeAPI) {
      if (scope !== this.active()) {
        this.active()?.pause();
      }
      this.stack = this.stack.filter((s) => s !== scope);
      this.stack.unshift(scope);
    },
    remove(scope: FocusScopeAPI) {
      this.stack = this.stack.filter((s) => s !== scope);
      this.active()?.resume();
    },
  });

/**
 * Traps tab focus within an active container and manages autofocus on mount/unmount.
 *
 * Ported from Kobalte's createFocusScope primitive.
 */
export function useFocusScope<T extends HTMLElement = HTMLElement>(ref: Ref<T>, props: UseFocusScopeProps = {}): void {
  if (!isRef(ref)) {
    throw new SeidrError("Invalid Ref");
  }

  if (isServer()) {
    return;
  }

  let paused = false;
  let lastContainer: T | null = null;
  let mountAutoFocusTimeoutId: ReturnType<typeof setTimeout> | undefined;
  let lastFocusedElement: HTMLElement | null = null;

  const getDoc = (): Document => getOwnerDocument(ref() ?? lastContainer);

  const getTrapFocus = (): boolean => !unwrapValue(props.isDisabled) && !!unwrapValue(props.trapFocus);

  const clearMountAutoFocus = () => {
    if (!isUndef(mountAutoFocusTimeoutId)) {
      clearTimeout(mountAutoFocusTimeoutId);
      mountAutoFocusTimeoutId = undefined;
    }
  };

  const tabbables = () => {
    const container = ref();
    return container ? getAllTabbableIn(container, true).filter((el) => !el.hasAttribute("data-focus-trap")) : [];
  };

  const firstTabbable = () => {
    const items = tabbables();
    return items.length > 0 ? items[0] : null;
  };

  const lastTabbable = () => {
    const items = tabbables();
    return items.length > 0 ? items[items.length - 1] : null;
  };

  let startSentinel: HTMLElement | null = null;
  let endSentinel: HTMLElement | null = null;
  let previouslyFocusedElement: HTMLElement | null = null;

  const createSentinel = () => {
    return $("span", {
      dataFocusTrap: "",
      tabIndex: 0,
      style: VISUALLY_HIDDEN_STYLES,
    });
  };

  const removeSentinels = () => {
    if (startSentinel) {
      startSentinel.remove();
      startSentinel = null;
    }
    if (endSentinel) {
      endSentinel.remove();
      endSentinel = null;
    }
  };

  const onSentinelFocus = (event: FocusEvent) => {
    const first = firstTabbable();
    const last = lastTabbable();

    if (event.relatedTarget === first) {
      focusWithoutScrolling(last);
    } else {
      focusWithoutScrolling(first);
    }
  };

  const onDocFocusIn = (event: FocusEvent) => {
    if (!getTrapFocus() || paused) return;

    const container = ref();
    const target = event.target as HTMLElement | null;

    if (!container || !target) return;
    if (target.closest(`[${DATA_TOP_LAYER_ATTR}]`)) return;

    if (container.contains(target)) {
      lastFocusedElement = target;
    } else {
      focusWithoutScrolling(lastFocusedElement ?? firstTabbable() ?? container);
    }
  };

  const onDocFocusOut = (event: FocusEvent) => {
    if (!getTrapFocus() || paused) return;

    const container = ref();
    const relatedTarget = event.relatedTarget as HTMLElement | null;
    const target = relatedTarget ?? (getDoc().activeElement as HTMLElement | null);

    if (!container || !target) return;
    if (target.closest(`[${DATA_TOP_LAYER_ATTR}]`)) return;

    if (!container.contains(target)) {
      focusWithoutScrolling(lastFocusedElement ?? firstTabbable() ?? container);
    }
  };

  const detachTrap = () => {
    removeSentinels();
    const doc = getDoc();
    doc.removeEventListener("focusin", onDocFocusIn);
    doc.removeEventListener("focusout", onDocFocusOut);
  };

  const attachTrap = () => {
    detachTrap();

    const container = ref();
    if (!container || !getTrapFocus() || paused) return;

    startSentinel = createSentinel();
    endSentinel = createSentinel();

    startSentinel.addEventListener("focusin", onSentinelFocus);
    endSentinel.addEventListener("focusin", onSentinelFocus);

    container.insertAdjacentElement("afterbegin", startSentinel);
    container.insertAdjacentElement("beforeend", endSentinel);

    const doc = getDoc();
    doc.addEventListener("focusin", onDocFocusIn);
    doc.addEventListener("focusout", onDocFocusOut);
  };

  const focusScope: FocusScopeAPI = {
    pause() {
      if (!paused) {
        paused = true;
        detachTrap();
      }
    },
    resume() {
      if (paused) {
        paused = false;
        attachTrap();
      }
    },
  };

  const setupScope = (container: T) => {
    paused = false;
    lastContainer = container;
    getFocusScopeStack().add(focusScope);

    previouslyFocusedElement = getDoc().activeElement as HTMLElement | null;
    const hasFocusedCandidate = previouslyFocusedElement && container.contains(previouslyFocusedElement);

    if (!hasFocusedCandidate) {
      const mountEvent = new CustomEvent(AUTOFOCUS_ON_MOUNT_EVENT, EVENT_OPTIONS);
      if (props.onMountAutoFocus) {
        container.addEventListener(AUTOFOCUS_ON_MOUNT_EVENT, props.onMountAutoFocus, { once: true });
      }
      container.dispatchEvent(mountEvent);

      if (!mountEvent.defaultPrevented) {
        clearMountAutoFocus();
        mountAutoFocusTimeoutId = setTimeout(() => {
          mountAutoFocusTimeoutId = undefined;
          if (ref() !== container) return;
          const first = firstTabbable();
          focusWithoutScrolling(first ?? container);
        }, 0);
      }
    }

    attachTrap();
  };

  const teardownScope = () => {
    clearMountAutoFocus();
    detachTrap();

    const container = lastContainer;
    if (!container) {
      getFocusScopeStack().remove(focusScope);
      return;
    }
    lastContainer = null;

    const unmountEvent = new CustomEvent(AUTOFOCUS_ON_UNMOUNT_EVENT, EVENT_OPTIONS);
    if (props.onUnmountAutoFocus) {
      container.addEventListener(AUTOFOCUS_ON_UNMOUNT_EVENT, props.onUnmountAutoFocus, { once: true });
    }
    container.dispatchEvent(unmountEvent);

    if (!unmountEvent.defaultPrevented && previouslyFocusedElement) {
      focusWithoutScrolling(previouslyFocusedElement);
    }

    previouslyFocusedElement = null;
    lastFocusedElement = null;
    getFocusScopeStack().remove(focusScope);
  };

  const syncScope = () => {
    const container = unwrapValue(props.isDisabled) ? null : ref();
    if (container === lastContainer) return;
    if (lastContainer) teardownScope();
    if (container) setupScope(container);
  };
  ref.bind(syncScope);
  if (isValue(props.isDisabled)) props.isDisabled.watch(syncScope);

  if (isValue(props.trapFocus)) {
    props.trapFocus.watch((trap) => {
      if (trap && !paused) {
        attachTrap();
      } else {
        detachTrap();
      }
    });
  }

  onUnmounted(teardownScope);
}
