import {
  $,
  composeRefs,
  createRef,
  isRef,
  onUnmounted,
  type Ref,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_TOGGLE_GROUP, DATA_PART_ITEM } from "../constants.js";
import { createSelectionDataSet } from "../utils/dataset.js";
import { composeEventHandlers } from "../utils/events.js";
import { orReactive, toARIABool, toARIABoolStrict, toDataAttr } from "../utils/reactive.js";
import type { ToggleGroupItemProps } from "./types.js";
import { isUndef } from "@fimbul-works/hvat";

/**
 * Toggle button item within a ToggleGroup (role="button" or native <button>).
 */
export function ToggleGroupItem<T extends keyof SeidrElementTagNameMap = "button">(
  props: ToggleGroupItemProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "button" as T,
    instance: toggleGroup,
    value,
    disabled: itemDisabledProp = false,
    ref: userRef,
    onclick: userOnClick,
    onkeydown: userOnKeyDown,
    onfocus: userOnFocus,
    type: userType,
    role: userRole,
    tabIndex: userTabIndex,
    dataComponent = DATA_COMPONENT_TOGGLE_GROUP,
    dataPart = DATA_PART_ITEM,
    ...rest
  } = props;

  if (!toggleGroup) {
    throw new SeidrError("ToggleGroupItem requires an instance coordinator");
  }

  if (isUndef(value)) {
    throw new SeidrError("ToggleGroupItem requires a unique 'value' prop");
  }

  const effectiveDisabled = orReactive(toggleGroup.isDisabled, itemDisabledProp);

  const internalRef = createRef<HTMLElement>();
  const itemRef = (isRef<HTMLElement>(userRef)
    ? composeRefs<HTMLElement>(internalRef, userRef)
    : internalRef) as unknown as Ref<SeidrElementTagNameMap[T]>;

  if (isRef<HTMLElement>(userRef)) {
    onUnmounted(() => {
      userRef(null);
    });
  }

  internalRef.bind((el) => {
    if (el) {
      return toggleGroup.registerItem(value, el, effectiveDisabled);
    }
  });

  const handleClick = composeEventHandlers(
    userOnClick,
    () => {
      if (unwrapValue(effectiveDisabled)) return;
      toggleGroup.toggle(value);
    },
    { checkDefaultPrevented: true },
  );

  const handleKeyDown = composeEventHandlers(
    userOnKeyDown,
    (e: KeyboardEvent) => {
      toggleGroup.handleItemKeyDown(e, value);
    },
    { checkDefaultPrevented: true },
  );

  const handleFocus = composeEventHandlers(userOnFocus, () => {
    if (!unwrapValue(effectiveDisabled)) {
      toggleGroup.focusedKey(value);
    }
  });

  const isPressed = toggleGroup.isSelected(value);
  const tabIndex = userTabIndex ?? toggleGroup.getItemTabIndex(value, effectiveDisabled);
  const isNativeButton = as === "button";

  return $(
    as,
    {
      ref: itemRef,
      dataOrientation: toggleGroup.orientation,
      ...createSelectionDataSet({ isDisabled: effectiveDisabled }),
      ariaPressed: toARIABoolStrict(isPressed),
      dataPressed: toDataAttr(isPressed),
      tabIndex,
      ...(isNativeButton
        ? {
            type: userType ?? "button",
            disabled: effectiveDisabled,
            ...(!isUndef(userRole) ? { role: userRole } : {}),
          }
        : {
            role: userRole ?? "button",
            ariaDisabled: toARIABool(effectiveDisabled),
            ...(!isUndef(userType) ? { type: userType } : {}),
          }),
      onclick: handleClick,
      onkeydown: handleKeyDown,
      onfocus: handleFocus,
      ...rest,
      dataComponent,
      dataPart,
    } as SeidrElementProps<T>,
    children,
  );
}
