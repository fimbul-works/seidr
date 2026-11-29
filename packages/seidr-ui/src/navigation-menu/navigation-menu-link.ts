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
  unwrapValue,
  useId,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_NAVIGATION_MENU, DATA_PART_LINK } from "../constants.js";
import { composeEventHandlers } from "../utils/events.js";
import { combineReactive, mapReactive, orReactive, toARIABool, toDataAttr } from "../utils/reactive.js";
import type { NavigationMenuLinkProps } from "./types.js";
import { resolveNavigationMenuChildren } from "./util.js";
import { isUndef } from "@fimbul-works/hvat";

const normalizeAriaBool = (val: boolean | "true" | "false" | null | undefined): boolean =>
  val === true || val === "true";

/**
 * Direct navigation link item in a NavigationMenu (role="menuitem").
 */
export function NavigationMenuLink<T extends keyof SeidrElementTagNameMap = "a">(
  props: NavigationMenuLinkProps<T> = {} as NavigationMenuLinkProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "a" as T,
    navigationMenuInstance: navMenu,
    value: userValue,
    dataComponent = DATA_COMPONENT_NAVIGATION_MENU,
    ref: userRef,
    href,
    target,
    rel,
    disabled,
    ariaDisabled,
    onclick: userOnClick,
    onfocus: userOnFocus,
    onpointerenter: userOnPointerEnter,
    children: propsChildren,
    ...rest
  } = props;

  const autoId = useId("NavLink");
  const value = !isUndef(userValue) ? unwrapValue(userValue) : autoId;

  const disabledFlag: ReactiveValue<boolean> = !isUndef(disabled) ? mapReactive(disabled, Boolean) : false;
  const ariaDisabledFlag: ReactiveValue<boolean> = !isUndef(ariaDisabled)
    ? mapReactive(ariaDisabled, normalizeAriaBool)
    : false;
  const effectiveDisabled = orReactive(disabledFlag, ariaDisabledFlag);

  const internalRef = createRef<HTMLElement>();
  const mergedRef = isRef(userRef) ? composeRefs(internalRef, userRef) : internalRef;

  const unregister = navMenu?.registerMenu({
    value,
    focusTrigger: () => {
      internalRef()?.focus();
    },
    getTriggerElement: () => internalRef(),
    open: () => {},
    close: () => {},
    isDisabled: () => Boolean(unwrapValue(effectiveDisabled)),
  });

  if (getComponentScope()) {
    onUnmounted(() => {
      unregister?.();
      if (isRef(userRef)) {
        userRef(null);
      }
    });
  }

  const composedClick = composeEventHandlers<PointerEvent>(userOnClick, () => {}, { checkDefaultPrevented: true });

  const handleClick = (e: PointerEvent) => {
    if (unwrapValue(effectiveDisabled)) {
      e.preventDefault();
      return;
    }
    composedClick(e);
  };

  const handleFocus = composeEventHandlers<FocusEvent>(
    userOnFocus,
    () => {
      if (navMenu && !unwrapValue(effectiveDisabled)) {
        navMenu.setActiveTrigger(value);
      }
    },
    { checkDefaultPrevented: true },
  );

  const handlePointerEnter = composeEventHandlers<PointerEvent>(
    userOnPointerEnter,
    () => {
      if (navMenu?.isOpen()) {
        navMenu.closeMenu();
      }
    },
    { checkDefaultPrevented: true },
  );

  const tabIndex = navMenu
    ? combineReactive([navMenu.activeTrigger, effectiveDisabled], () =>
        !unwrapValue(effectiveDisabled) && navMenu.activeTrigger() === value ? 0 : -1,
      )
    : mapReactive(effectiveDisabled, (d) => (d ? -1 : 0));

  return $(
    as,
    {
      ref: mergedRef,
      role: "menuitem",
      href,
      target,
      rel,
      ariaDisabled: toARIABool(effectiveDisabled),
      tabIndex,
      dataComponent,
      dataPart: DATA_PART_LINK,
      dataValue: value,
      dataDisabled: toDataAttr(effectiveDisabled),
      onclick: handleClick,
      onfocus: handleFocus,
      onpointerenter: handlePointerEnter,
      ...rest,
    } as SeidrElementProps<T>,
    resolveNavigationMenuChildren(children, propsChildren),
  );
}
