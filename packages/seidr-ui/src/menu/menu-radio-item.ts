import {
  $,
  composeRefs,
  createRef,
  getComponentScope,
  isRef,
  onUnmounted,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_MENU, DATA_PART_RADIO_ITEM } from "../constants.js";
import { createSelectionDataSet } from "../utils/dataset.js";
import { composeEventHandlers } from "../utils/events.js";
import { orReactive, toARIABool, toARIABoolStrict, toDataAttr } from "../utils/reactive.js";
import { resolveMenuChildren } from "./menu-panel.js";
import type { MenuRadioItemProps } from "./types.js";
import { isUndef } from "@fimbul-works/hvat";

/**
 * Radio selection item within a Menu radio group (`role="menuitemradio"`).
 */
export function MenuRadioItem<T extends keyof SeidrElementTagNameMap = "div">(
  props: MenuRadioItemProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance: menu,
    dataComponent = DATA_COMPONENT_MENU,
    value,
    radioGroupInstance,
    disabled: itemDisabledProp,
    textValue,
    closeOnSelect = false,
    onSelect,
    ref: userRef,
    onclick: userOnClick,
    onpointermove: userOnPointerMove,
    children: propsChildren,
    ...rest
  } = props;

  if (!menu) {
    throw new SeidrError("MenuRadioItem requires a menu instance coordinator");
  }

  if (!radioGroupInstance) {
    throw new SeidrError("MenuRadioItem requires a radioGroupInstance coordinator");
  }

  if (isUndef(value)) {
    throw new SeidrError("MenuRadioItem requires a unique 'value' prop");
  }

  const isDisabled = orReactive(radioGroupInstance.isDisabled, itemDisabledProp);
  const isSelected = radioGroupInstance.isSelected(value);
  const isHighlighted = menu.highlightedValue.as((h) => h === value);

  const internalRef = createRef<HTMLElement>();
  const mergedRef = isRef(userRef) ? composeRefs(internalRef, userRef) : internalRef;

  const select = () => {
    if (unwrapValue(isDisabled)) return;
    radioGroupInstance.setSelectedValue(value);
    onSelect?.();
    if (closeOnSelect) {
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
      role: "menuitemradio",
      tabIndex: -1,
      ariaChecked: toARIABoolStrict(isSelected),
      ariaDisabled: toARIABool(isDisabled),
      dataComponent,
      dataPart: DATA_PART_RADIO_ITEM,
      dataValue: value,
      ...createSelectionDataSet({ isHighlighted, isDisabled }),
      dataChecked: toDataAttr(isSelected),
      onclick: handleClick,
      onpointermove: handlePointerMove,
      ...rest,
    } as SeidrElementProps<T>,
    resolveMenuChildren(children, propsChildren),
  );
}
