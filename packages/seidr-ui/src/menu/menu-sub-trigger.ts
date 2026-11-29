import {
  $,
  composeRefs,
  createRef,
  getComponentScope,
  inClient,
  isRef,
  onUnmounted,
  type ReactiveValue,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  unwrapValue,
  useId,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_MENU, DATA_PART_SUB_TRIGGER } from "../constants.js";
import { createSelectionDataSet } from "../utils/dataset.js";
import { composeEventHandlers } from "../utils/events.js";
import { combineReactive, deriveId, mapReactive, toARIABool, toARIABoolStrict } from "../utils/reactive.js";
import { resolveMenuChildren } from "./menu-panel.js";
import type { MenuSubTriggerProps } from "./types.js";
import { isUndef } from "@fimbul-works/hvat";

const SUBMENU_HOVER_OPEN_DELAY = 100;

/**
 * An item within a Menu that triggers opening a nested submenu (`role="menuitem"`).
 */
export function MenuSubTrigger<T extends keyof SeidrElementTagNameMap = "div">(
  props: MenuSubTriggerProps<T> = {} as MenuSubTriggerProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance: menu,
    subInstance,
    dataComponent = DATA_COMPONENT_MENU,
    id: customId,
    value: userValue,
    disabled: itemDisabledProp,
    textValue,
    ref: userRef,
    onclick: userOnClick,
    onpointermove: userOnPointerMove,
    onpointerleave: userOnPointerLeave,
    children: propsChildren,
    ...rest
  } = props;

  if (!menu) {
    throw new SeidrError("MenuSubTrigger requires an outer menu instance coordinator");
  }

  if (!subInstance) {
    throw new SeidrError("MenuSubTrigger requires a subInstance coordinator");
  }

  const value = userValue ?? useId("MenuSubTrigger");
  const isDisabled: ReactiveValue<boolean> = isUndef(itemDisabledProp) ? false : mapReactive(itemDisabledProp, Boolean);
  const isHighlighted = menu.highlightedValue.as((h) => h === value);

  const resolvedId = customId ?? deriveId(subInstance.id, "trigger");
  const unregisterTriggerId = subInstance.registerTriggerId(resolvedId);

  const internalRef = createRef<HTMLElement>();
  const mergedRef = isRef(userRef) ? composeRefs(internalRef, userRef) : internalRef;

  internalRef.bind((el) => {
    subInstance.triggerRef(el);
  });

  let hoverOpenTimer: ReturnType<typeof setTimeout> | undefined;

  const clearHoverTimer = () => {
    if (!isUndef(hoverOpenTimer)) {
      clearTimeout(hoverOpenTimer);
      hoverOpenTimer = undefined;
    }
  };

  const openSubmenu = () => {
    if (unwrapValue(isDisabled)) return;
    clearHoverTimer();
    subInstance.open();
    subInstance.focusItem("first");
  };

  const unregisterItem = menu.registerItem({
    value,
    getElement: () => internalRef(),
    isDisabled: () => Boolean(unwrapValue(isDisabled)),
    getTextValue: () => {
      const tv = unwrapValue(textValue);
      return tv ?? internalRef()?.textContent ?? "";
    },
    isSubmenuTrigger: true,
    openSubmenu,
  });

  if (getComponentScope()) {
    onUnmounted(() => {
      clearHoverTimer();
      unregisterItem();
      unregisterTriggerId();
      subInstance.triggerRef(null);
      if (isRef(userRef)) {
        userRef(null);
      }
    });
  }

  const handleClick = composeEventHandlers<PointerEvent>(
    userOnClick,
    () => {
      if (unwrapValue(isDisabled)) return;
      clearHoverTimer();
      subInstance.toggle();
    },
    { checkDefaultPrevented: true },
  );

  const handlePointerMove = composeEventHandlers<PointerEvent>(
    userOnPointerMove,
    (e) => {
      if (unwrapValue(isDisabled)) return;
      if (e.pointerType !== "mouse") return;
      menu.highlightItem(value);
      if (!subInstance.isOpen() && isUndef(hoverOpenTimer)) {
        inClient(() => {
          hoverOpenTimer = setTimeout(() => {
            hoverOpenTimer = undefined;
            if (menu.isOpen() && !unwrapValue(isDisabled)) {
              subInstance.open();
            }
          }, SUBMENU_HOVER_OPEN_DELAY);
        });
      }
    },
    { checkDefaultPrevented: true },
  );

  const handlePointerLeave = composeEventHandlers<PointerEvent>(
    userOnPointerLeave,
    (e) => {
      if (e.pointerType === "mouse") {
        clearHoverTimer();
      }
    },
    { checkDefaultPrevented: false },
  );

  const ariaControls = combineReactive([subInstance.isOpen, subInstance.contentId], () =>
    subInstance.isOpen() ? subInstance.contentId() : undefined,
  );

  return $(
    as,
    {
      id: resolvedId,
      ref: mergedRef,
      role: "menuitem",
      tabIndex: -1,
      ariaHasPopup: "menu",
      ariaExpanded: toARIABoolStrict(subInstance.isOpen),
      ariaControls,
      ariaDisabled: toARIABool(isDisabled),
      dataComponent,
      dataPart: DATA_PART_SUB_TRIGGER,
      ...subInstance.dataset,
      ...createSelectionDataSet({ isHighlighted, isDisabled }),
      onclick: handleClick,
      onpointermove: handlePointerMove,
      onpointerleave: handlePointerLeave,
      ...rest,
    } as SeidrElementProps<T>,
    resolveMenuChildren(children, propsChildren),
  );
}
