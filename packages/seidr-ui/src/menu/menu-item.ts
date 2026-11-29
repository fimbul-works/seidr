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
  useId,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_MENU, DATA_PART_ITEM } from "../constants.js";
import { createSelectionDataSet } from "../utils/dataset.js";
import { composeEventHandlers } from "../utils/events.js";
import { mapReactive, toARIABool } from "../utils/reactive.js";
import { resolveMenuChildren } from "./menu-panel.js";
import type { MenuItemProps } from "./types.js";
import { isUndef } from "@fimbul-works/hvat";

/**
 * Standard selectable item within a Menu dropdown (`role="menuitem"`).
 */
export function MenuItem<T extends keyof SeidrElementTagNameMap = "div">(
  props: MenuItemProps<T> = {} as MenuItemProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance: menu,
    dataComponent = DATA_COMPONENT_MENU,
    value: userValue,
    disabled: itemDisabledProp,
    textValue,
    closeOnSelect,
    onSelect,
    ref: userRef,
    onclick: userOnClick,
    onpointermove: userOnPointerMove,
    children: propsChildren,
    ...rest
  } = props;

  if (!menu) {
    throw new SeidrError("MenuItem requires an instance coordinator");
  }

  const value = userValue ?? useId("MenuItem");
  const effectiveCloseOnSelect = closeOnSelect ?? menu.closeOnSelect;
  const isDisabled: ReactiveValue<boolean> = isUndef(itemDisabledProp) ? false : mapReactive(itemDisabledProp, Boolean);
  const isHighlighted = menu.highlightedValue.as((h) => h === value);

  const internalRef = createRef<HTMLElement>();
  const mergedRef = isRef(userRef) ? composeRefs(internalRef, userRef) : internalRef;

  const select = () => {
    if (unwrapValue(isDisabled)) return;
    onSelect?.();
    if (effectiveCloseOnSelect) {
      menu.rootMenu.close(true);
    }
  };

  const unregisterItem = menu.registerItem({
    value,
    getElement: () => internalRef(),
    isDisabled: () => Boolean(unwrapValue(isDisabled)),
    getTextValue: () => {
      const tv = unwrapValue(textValue);
      return tv ?? internalRef()?.textContent ?? "";
    },
    select,
  });

  if (getComponentScope()) {
    onUnmounted(() => {
      unregisterItem();
      if (isRef(userRef)) {
        userRef(null);
      }
    });
  }

  const handleClick = composeEventHandlers<PointerEvent>(
    userOnClick,
    () => {
      select();
    },
    { checkDefaultPrevented: true },
  );

  const handlePointerMove = composeEventHandlers<PointerEvent>(
    userOnPointerMove,
    () => {
      if (!unwrapValue(isDisabled)) {
        menu.highlightItem(value);
      }
    },
    { checkDefaultPrevented: true },
  );

  return $(
    as,
    {
      ref: mergedRef,
      role: "menuitem",
      tabIndex: -1,
      ariaDisabled: toARIABool(isDisabled),
      dataComponent,
      dataPart: DATA_PART_ITEM,
      dataValue: value,
      ...createSelectionDataSet({ isHighlighted, isDisabled }),
      onclick: handleClick,
      onpointermove: handlePointerMove,
      ...rest,
    } as SeidrElementProps<T>,
    resolveMenuChildren(children, propsChildren),
  );
}
