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
import { DATA_COMPONENT_MENU, DATA_PART_CHECKBOX_ITEM } from "../constants.js";
import { createControlledValue } from "../utils/controlled.js";
import { createSelectionDataSet } from "../utils/dataset.js";
import { composeEventHandlers } from "../utils/events.js";
import { mapReactive, toARIABool } from "../utils/reactive.js";
import { resolveMenuChildren } from "./menu-panel.js";
import type { MenuCheckboxItemProps } from "./types.js";
import { isUndef } from "@fimbul-works/hvat";

/**
 * Checkbox toggle item within a Menu dropdown (`role="menuitemcheckbox"`).
 */
export function MenuCheckboxItem<T extends keyof SeidrElementTagNameMap = "div">(
  props: MenuCheckboxItemProps<T> = {} as MenuCheckboxItemProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance: menu,
    dataComponent = DATA_COMPONENT_MENU,
    value: userValue,
    checked: controlledChecked,
    defaultChecked = false,
    onChange,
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
    throw new SeidrError("MenuCheckboxItem requires an instance coordinator");
  }

  const value = userValue ?? useId("MenuCheckbox");
  const isDisabled: ReactiveValue<boolean> = isUndef(itemDisabledProp) ? false : mapReactive(itemDisabledProp, Boolean);

  const checkedControl = createControlledValue<boolean | "mixed">({
    value: controlledChecked,
    defaultValue: defaultChecked,
    onChange: onChange ? (val) => onChange(val === true) : undefined,
    isBlocked: () => Boolean(unwrapValue(isDisabled)),
  });

  const isHighlighted = menu.highlightedValue.as((h) => h === value);
  const ariaChecked = mapReactive(checkedControl.value, (c): "true" | "false" | "mixed" =>
    c === "mixed" ? "mixed" : c ? "true" : "false",
  );
  const dataChecked = mapReactive(checkedControl.value, (c) => (c === true ? "" : undefined));
  const dataIndeterminate = mapReactive(checkedControl.value, (c) => (c === "mixed" ? "" : undefined));

  const internalRef = createRef<HTMLElement>();
  const mergedRef = isRef(userRef) ? composeRefs(internalRef, userRef) : internalRef;

  const select = () => {
    if (unwrapValue(isDisabled)) return;
    const current = checkedControl.get();
    const next = current === "mixed" ? true : !current;
    checkedControl.setValue(next);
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
      role: "menuitemcheckbox",
      tabIndex: -1,
      ariaChecked,
      ariaDisabled: toARIABool(isDisabled),
      dataComponent,
      dataPart: DATA_PART_CHECKBOX_ITEM,
      dataValue: value,
      ...createSelectionDataSet({ isHighlighted, isDisabled }),
      dataChecked,
      dataIndeterminate,
      onclick: handleClick,
      onpointermove: handlePointerMove,
      ...rest,
    } as SeidrElementProps<T>,
    resolveMenuChildren(children, propsChildren),
  );
}
