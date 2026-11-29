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
import { DATA_COMPONENT_MENU, DATA_PART_TRIGGER } from "../constants.js";
import { extractARIAProps } from "../utils/aria.js";
import { composeEventHandlers } from "../utils/events.js";
import { combineReactive, deriveId, mapReactive, toARIABool, toARIABoolStrict, toDataAttr } from "../utils/reactive.js";
import type { MenuTriggerProps } from "./types.js";

/**
 * Trigger button element for activating a Menu dropdown.
 */
export function MenuTrigger<T extends keyof SeidrElementTagNameMap = "button">(
  props: MenuTriggerProps<T> = {} as MenuTriggerProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "button" as T,
    instance: menu,
    dataComponent = DATA_COMPONENT_MENU,
    id: customId,
    disabled: disabledProp,
    ref: userRef,
    onkeydown: userOnKeyDown,
    onclick: userOnClick,
    type: userType,
    ...rawRest
  } = props;

  if (!menu) {
    throw new SeidrError("MenuTrigger requires an instance coordinator");
  }

  const [ariaProps, rest] = extractARIAProps(rawRest);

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

  const isDisabled: ReactiveValue<boolean> = disabledProp === undefined ? false : mapReactive(disabledProp, Boolean);

  const composedClick = composeEventHandlers<PointerEvent>(
    userOnClick,
    (e) => {
      menu.handleTriggerClick(e);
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

  const composedKeyDown = composeEventHandlers<KeyboardEvent>(
    userOnKeyDown,
    (e) => {
      menu.handleTriggerKeyDown(e);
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
  const ariaControls = combineReactive([menu.isOpen, menu.contentId], () =>
    menu.isOpen() ? menu.contentId() : undefined,
  );

  return $(
    as,
    {
      id: resolvedId,
      ref: mergedRef,
      type: isButton ? (userType ?? "button") : userType,
      ...(isButton ? { disabled: isDisabled } : { role: "button", tabIndex: 0, ariaDisabled: toARIABool(isDisabled) }),
      ariaHasPopup: "menu",
      ariaExpanded: toARIABoolStrict(menu.isOpen),
      ariaControls,
      ...(!isUndef(ariaProps.ariaLabel) ? { ariaLabel: ariaProps.ariaLabel } : {}),
      ...(!isUndef(ariaProps.ariaLabelledBy) ? { ariaLabelledBy: ariaProps.ariaLabelledBy } : {}),
      ...(!isUndef(ariaProps.ariaDescribedBy) ? { ariaDescribedBy: ariaProps.ariaDescribedBy } : {}),
      ...(!isUndef(ariaProps.ariaErrorMessage) ? { ariaErrorMessage: ariaProps.ariaErrorMessage } : {}),
      dataComponent,
      dataPart: DATA_PART_TRIGGER,
      ...menu.dataset,
      dataDisabled: toDataAttr(isDisabled),
      onclick: handleClick,
      onkeydown: handleKeyDown,
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
