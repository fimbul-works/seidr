import { isUndef } from "@fimbul-works/hvat";
import {
  $,
  composeRefs,
  createRef,
  type DerivedValue,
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
import { DATA_COMPONENT_MENUBAR, DATA_PART_TRIGGER } from "../constants.js";
import { resolveMenuChildren } from "../menu/menu-panel.js";
import { extractARIAProps } from "../utils/aria.js";
import { composeEventHandlers } from "../utils/events.js";
import { combineReactive, deriveId, mapReactive, toARIABool, toARIABoolStrict, toDataAttr } from "../utils/reactive.js";
import type { MenubarTriggerProps } from "./types.js";

/**
 * Top-level trigger button in a Menubar (role="menuitem" with aria-haspopup="menu").
 */
export function MenubarTrigger<T extends keyof SeidrElementTagNameMap = "button">(
  props: MenubarTriggerProps<T> = {} as MenubarTriggerProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "button" as T,
    instance: menu,
    menubarInstance: menubar,
    menuValue,
    dataComponent = DATA_COMPONENT_MENUBAR,
    id: customId,
    disabled: disabledProp,
    ref: userRef,
    type: userType,
    onclick: userOnClick,
    onfocus: userOnFocus,
    onmouseenter: userOnMouseEnter,
    onkeydown: userOnKeyDown,
    children: propsChildren,
    ...rawRest
  } = props;

  if (!menu) {
    throw new SeidrError("MenubarTrigger requires a menu instance coordinator");
  }

  if (!menubar) {
    throw new SeidrError("MenubarTrigger requires a menubarInstance coordinator");
  }

  const [ariaProps, rest] = extractARIAProps(rawRest);

  const value = menuValue ?? unwrapValue(menu.id);
  const isHorizontal = menubar.orientation === "horizontal";
  const isDisabled: ReactiveValue<boolean> = disabledProp === undefined ? false : mapReactive(disabledProp, Boolean);

  const resolvedId = customId ?? deriveId(menu.id, "trigger");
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

  const isCurrentActive: DerivedValue<boolean> = menubar.activeTrigger.as((a) => a === value);
  const isMenuOpen = menu.isOpen;

  const composedClick = composeEventHandlers<PointerEvent>(
    userOnClick,
    () => {
      if (isMenuOpen()) {
        menubar.closeMenu();
      } else {
        menubar.openMenu(value);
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

  const composedFocus = composeEventHandlers<FocusEvent>(
    userOnFocus,
    () => {
      menubar.setActiveTrigger(value);
    },
    { checkDefaultPrevented: true },
  );

  const handleFocus = (e: FocusEvent) => {
    if (unwrapValue(isDisabled)) {
      return;
    }
    composedFocus(e);
  };

  const composedMouseEnter = composeEventHandlers<MouseEvent>(
    userOnMouseEnter,
    () => {
      // Desktop menubar behavior: switch to hovered menu immediately if any menu is currently open
      if (menubar.isOpen() && menubar.value() !== value) {
        menubar.openMenu(value);
      }
    },
    { checkDefaultPrevented: true },
  );

  const handleMouseEnter = (e: MouseEvent) => {
    if (unwrapValue(isDisabled)) {
      return;
    }
    composedMouseEnter(e);
  };

  const composedKeyDown = composeEventHandlers<KeyboardEvent>(
    userOnKeyDown,
    (e) => {
      const openFirstKey = isHorizontal ? "ArrowDown" : "ArrowRight";
      const openLastKey = isHorizontal ? "ArrowUp" : "ArrowLeft";

      if (e.key === openFirstKey) {
        e.preventDefault();
        e.stopPropagation();
        menubar.openMenu(value, "first");
        return;
      }

      if (e.key === openLastKey) {
        e.preventDefault();
        e.stopPropagation();
        menubar.openMenu(value, "last");
        return;
      }

      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        e.stopPropagation();
        if (isMenuOpen()) {
          menubar.closeMenu();
        } else {
          menubar.openMenu(value, "first");
        }
        return;
      }

      // Let ArrowRight / ArrowLeft / Home / End bubble to MenubarRoot or trigger directly
      if (
        e.key === "ArrowRight" ||
        e.key === "ArrowLeft" ||
        e.key === "ArrowUp" ||
        e.key === "ArrowDown" ||
        e.key === "Home" ||
        e.key === "End"
      ) {
        menubar.handleRootKeyDown(e);
      }
    },
    { checkDefaultPrevented: true },
  );

  const handleKeyDown = (e: KeyboardEvent) => {
    if (unwrapValue(isDisabled)) {
      return;
    }
    composedKeyDown(e);
  };

  const isButton = as === "button";
  const tabIndex = combineReactive([isCurrentActive, isDisabled], () =>
    isCurrentActive() && !unwrapValue(isDisabled) ? 0 : -1,
  );
  const ariaControls = combineReactive([isMenuOpen, menu.contentId], () =>
    isMenuOpen() ? menu.contentId() : undefined,
  );

  return $(
    as,
    {
      id: resolvedId,
      ref: mergedRef,
      type: isButton ? (userType ?? "button") : userType,
      ...(isButton ? { disabled: isDisabled } : { ariaDisabled: toARIABool(isDisabled) }),
      role: "menuitem",
      tabIndex,
      ariaHasPopup: "menu",
      ariaExpanded: toARIABoolStrict(isMenuOpen),
      ariaControls,
      ...(!isUndef(ariaProps.ariaLabel) ? { ariaLabel: ariaProps.ariaLabel } : {}),
      ...(!isUndef(ariaProps.ariaLabelledBy) ? { ariaLabelledBy: ariaProps.ariaLabelledBy } : {}),
      ...(!isUndef(ariaProps.ariaDescribedBy) ? { ariaDescribedBy: ariaProps.ariaDescribedBy } : {}),
      ...(!isUndef(ariaProps.ariaErrorMessage) ? { ariaErrorMessage: ariaProps.ariaErrorMessage } : {}),
      dataComponent,
      dataPart: DATA_PART_TRIGGER,
      ...menu.dataset,
      dataHighlighted: toDataAttr(isCurrentActive),
      dataDisabled: toDataAttr(isDisabled),
      onclick: handleClick,
      onfocus: handleFocus,
      onmouseenter: handleMouseEnter,
      onkeydown: handleKeyDown,
      ...rest,
    } as SeidrElementProps<T>,
    resolveMenuChildren(children, propsChildren),
  );
}
