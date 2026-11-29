import { isUndef } from "@fimbul-works/hvat";
import {
  $,
  composeRefs,
  createRef,
  getComponentScope,
  isRef,
  onUnmounted,
  type ReactiveValue,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_NAVIGATION_MENU, DATA_PART_TRIGGER } from "../constants.js";
import { extractARIAProps } from "../utils/aria.js";
import { composeEventHandlers } from "../utils/events.js";
import { combineReactive, deriveId, mapReactive, toARIABool, toARIABoolStrict, toDataAttr } from "../utils/reactive.js";
import type { NavigationMenuTriggerProps } from "./types.js";
import { resolveNavigationMenuChildren } from "./util.js";

/**
 * Top-level trigger button in a NavigationMenu.
 */
export function NavigationMenuTrigger<T extends keyof SeidrElementTagNameMap = "button">(
  props: NavigationMenuTriggerProps<T> = {} as NavigationMenuTriggerProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "button" as T,
    instance: menu,
    navigationMenuInstance: navMenu,
    menuValue,
    dataComponent = DATA_COMPONENT_NAVIGATION_MENU,
    id: userId,
    disabled: disabledProp,
    ref: userRef,
    type: userType,
    onclick: userOnClick,
    onfocus: userOnFocus,
    onpointerenter: userOnPointerEnter,
    onpointerleave: userOnPointerLeave,
    onkeydown: userOnKeyDown,
    children: propsChildren,
    ...rawRest
  } = props;

  if (!menu) {
    throw new SeidrError("NavigationMenuTrigger requires a menu instance coordinator");
  }

  if (!navMenu) {
    throw new SeidrError("NavigationMenuTrigger requires a navigationMenuInstance coordinator");
  }

  const [ariaProps, rest] = extractARIAProps(rawRest);

  const value = menuValue ?? unwrapValue(menu.id);
  const resolvedId = userId ?? deriveId(menu.id, "trigger");
  const unregisterTriggerId = menu.registerTriggerId(resolvedId);

  const internalRef = createRef<HTMLElement>();
  const mergedRef = isRef(userRef) ? composeRefs(internalRef, userRef) : internalRef;

  internalRef.bind((el) => {
    menu.triggerRef(el);
  });

  if (getComponentScope()) {
    onUnmounted(() => {
      unregisterTriggerId();
      menu.triggerRef(null);
      if (isRef(userRef)) {
        userRef(null);
      }
    });
  }

  const isDisabled: ReactiveValue<boolean> = disabledProp !== undefined ? mapReactive(disabledProp, Boolean) : false;
  const isMenuOpen = menu.isOpen;

  const composedClick = composeEventHandlers<PointerEvent>(
    userOnClick,
    () => {
      if (isMenuOpen()) {
        navMenu.closeMenu();
      } else {
        navMenu.openMenu(value);
      }
    },
    { checkDefaultPrevented: true },
  );

  const handleClick = (e: PointerEvent) => {
    if (unwrapValue(isDisabled)) {
      e.preventDefault();
      return;
    }
    composedClick(e);
  };

  const handleFocus = composeEventHandlers<FocusEvent>(
    userOnFocus,
    () => {
      if (!unwrapValue(isDisabled)) {
        navMenu.setActiveTrigger(value);
      }
    },
    { checkDefaultPrevented: true },
  );

  const composedPointerEnter = composeEventHandlers<PointerEvent>(
    userOnPointerEnter,
    () => {
      navMenu.startHoverTimer(value);
    },
    { checkDefaultPrevented: true },
  );

  const handlePointerEnter = (e: PointerEvent) => {
    if (unwrapValue(isDisabled)) return;
    composedPointerEnter(e);
  };

  const handlePointerLeave = composeEventHandlers<PointerEvent>(
    userOnPointerLeave,
    () => {
      navMenu.startLeaveTimer();
    },
    { checkDefaultPrevented: true },
  );

  const composedKeyDown = composeEventHandlers<KeyboardEvent>(
    userOnKeyDown,
    (e) => {
      const isHorizontal = unwrapValue(navMenu.orientation) === "horizontal";
      const openKey = isHorizontal ? "ArrowDown" : "ArrowRight";
      const openLastKey = isHorizontal ? "ArrowUp" : "ArrowLeft";

      if (e.key === openKey) {
        e.preventDefault();
        e.stopPropagation();
        navMenu.openMenu(value, "first");
        return;
      }

      if (e.key === openLastKey) {
        e.preventDefault();
        e.stopPropagation();
        navMenu.openMenu(value, "last");
        return;
      }

      if (e.key === "Escape" && isMenuOpen()) {
        e.preventDefault();
        e.stopPropagation();
        navMenu.closeMenu();
      }
    },
    { checkDefaultPrevented: true },
  );

  const handleKeyDown = (e: KeyboardEvent) => {
    if (unwrapValue(isDisabled)) return;
    composedKeyDown(e);
  };

  const isButton = as === "button";
  const ariaControls = combineReactive([isMenuOpen, menu.contentId], () =>
    isMenuOpen() ? menu.contentId() : undefined,
  );
  const tabIndex = combineReactive([navMenu.activeTrigger, isDisabled], () =>
    !unwrapValue(isDisabled) && navMenu.activeTrigger() === value ? 0 : -1,
  );

  return $(
    as,
    {
      id: resolvedId,
      ref: mergedRef,
      type: isButton ? (userType ?? "button") : userType,
      ...(isButton ? { disabled: isDisabled } : { ariaDisabled: toARIABool(isDisabled) }),
      role: "menuitem",
      ariaHasPopup: "menu",
      ariaExpanded: toARIABoolStrict(isMenuOpen),
      ariaControls,
      ...(!isUndef(ariaProps.ariaLabel) ? { ariaLabel: ariaProps.ariaLabel } : {}),
      ...(!isUndef(ariaProps.ariaLabelledBy) ? { ariaLabelledBy: ariaProps.ariaLabelledBy } : {}),
      ...(!isUndef(ariaProps.ariaDescribedBy) ? { ariaDescribedBy: ariaProps.ariaDescribedBy } : {}),
      ...(!isUndef(ariaProps.ariaErrorMessage) ? { ariaErrorMessage: ariaProps.ariaErrorMessage } : {}),
      tabIndex,
      dataComponent,
      dataPart: DATA_PART_TRIGGER,
      dataValue: value,
      dataState: mapReactive(isMenuOpen, (o) => (o ? "open" : "closed")),
      ...menu.dataset,
      dataDisabled: toDataAttr(isDisabled),
      onclick: handleClick,
      onfocus: handleFocus,
      onpointerenter: handlePointerEnter,
      onpointerleave: handlePointerLeave,
      onkeydown: handleKeyDown,
      ...rest,
    } as SeidrElementProps<T>,
    resolveNavigationMenuChildren(children, propsChildren),
  );
}
