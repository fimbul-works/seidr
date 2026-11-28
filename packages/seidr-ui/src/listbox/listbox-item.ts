import { isUndef } from "@fimbul-works/hvat";
import {
  $,
  composeRefs,
  createRef,
  inClient,
  isRef,
  isValue,
  onUnmounted,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  Show,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_LISTBOX, DATA_PART_ITEM } from "../constants.js";
import { combineARIADescribedBy, combineARIALabelledBy, extractARIAProps } from "../utils/aria.js";
import { composeEventHandlers } from "../utils/events.js";
import { toARIABoolStrict } from "../utils/reactive.js";
import { ListboxItemDescription } from "./listbox-item-description.js";
import { ListboxItemIndicator } from "./listbox-item-indicator.js";
import { ListboxItemLabel } from "./listbox-item-label.js";
import type { ListboxItemProps, UseListboxItemResult } from "./types.js";
import { useListboxItem } from "./use-listbox-item.js";

/**
 * An item option within a Listbox widget (`role="option"`).
 */
export function ListboxItem<T extends keyof SeidrElementTagNameMap = "li">(
  props: ListboxItemProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "li" as T,
    instance: explicitInstance,
    listbox,
    value,
    disabled: itemDisabled,
    textValue,
    dataComponent = DATA_COMPONENT_LISTBOX,
    role = "option",
    label,
    description,
    indicator,
    ref: userRef,
    onclick: userOnClick,
    onkeydown: userOnKeyDown,
    onfocus: userOnFocus,
    onpointermove: userOnPointerMove,
    onpointerdown: userOnPointerDown,
    onpointerup: userOnPointerUp,
    ...rawRest
  } = props;

  const [ariaProps, rest] = extractARIAProps(rawRest);

  let item: UseListboxItemResult;
  if (explicitInstance) {
    item = explicitInstance;
  } else if (listbox) {
    item = useListboxItem(listbox, { value, disabled: itemDisabled, textValue });
  } else {
    throw new SeidrError("ListboxItem requires an instance coordinator or a listbox coordinator");
  }

  const resolvedTextValue = textValue !== undefined ? textValue : item.textValue;

  let unregister: (() => void) | undefined;
  const itemRef = createRef<SeidrElementTagNameMap[T]>();
  const mergedRef = isRef(userRef) ? composeRefs(itemRef, userRef) : itemRef;

  itemRef.bind((el) => {
    if (el) {
      unregister?.();
      unregister = item.listbox.registerItem({
        value,
        el,
        isItemDisabled: () => unwrapValue(item.isDisabled),
        textValue: () => unwrapValue(resolvedTextValue) ?? el.textContent?.trim() ?? value,
      });
    }
  });

  onUnmounted(() => {
    unregister?.();
    if (isRef(userRef)) {
      userRef(null);
    }
  });

  let isPointerDown = false;
  let lastSelectedTime = 0;

  const triggerSelection = () => {
    if (unwrapValue(item.isDisabled)) return;
    lastSelectedTime = Date.now();
    item.listbox.toggleOrSelect(value);
  };

  const handlePointerDown = composeEventHandlers<PointerEvent>(userOnPointerDown, (e) => {
    if (item.listbox.shouldUseVirtualFocus) {
      e.preventDefault();
    }
    isPointerDown = true;
  });

  const handlePointerUp = composeEventHandlers<PointerEvent>(userOnPointerUp, (e) => {
    if (isPointerDown && (e.button === 0 || isUndef(e.button))) {
      isPointerDown = false;
      triggerSelection();
    }
  });

  const handleClick = composeEventHandlers<PointerEvent>(
    userOnClick,
    () => {
      if (unwrapValue(item.isDisabled)) return;
      if (Date.now() - lastSelectedTime < 60) return;
      triggerSelection();
    },
    { checkDefaultPrevented: true },
  );

  const handlePointerMove = composeEventHandlers<PointerEvent>(
    userOnPointerMove,
    (e) => {
      if (unwrapValue(item.isDisabled) || e.pointerType !== "mouse") return;
      if (item.listbox.shouldFocusOnHover) {
        item.listbox.highlightValue(value);
        if (!item.listbox.shouldUseVirtualFocus) {
          inClient(() => {
            itemRef()?.focus?.();
          });
        }
      }
    },
    { checkDefaultPrevented: true },
  );

  const handleFocus = composeEventHandlers<FocusEvent>(userOnFocus, () => {
    if (!unwrapValue(item.isDisabled)) {
      item.listbox.highlightValue(value);
    }
  });

  const handleKeyDown = composeEventHandlers<KeyboardEvent>(
    userOnKeyDown,
    (e) => {
      item.listbox.handleItemKeyDown(e, value);
    },
    { checkDefaultPrevented: true },
  );

  const ariaSelected = item.listbox.selectionMode === "none" ? undefined : toARIABoolStrict(item.isSelected);
  const ariaDisabled = toARIABoolStrict(item.isDisabled);

  const ariaLabelledBy = combineARIALabelledBy({
    ariaLabelledBy: ariaProps.ariaLabelledBy,
    ariaLabel: ariaProps.ariaLabel,
    internalLabelId: item.labelId,
  });

  const ariaDescribedBy = combineARIADescribedBy({
    ariaDescribedBy: ariaProps.ariaDescribedBy,
    internalDescribedBy: item.descriptionId,
  });

  let itemContent: SeidrChild = children ?? [];
  if (isUndef(children) && (!isUndef(label) || !isUndef(description) || !isUndef(indicator))) {
    const parts: SeidrChild[] = [];
    if (!isUndef(label) && label !== null) {
      parts.push(ListboxItemLabel({ instance: item, dataComponent }, label));
    }
    if (!isUndef(description) && description !== null) {
      if (isValue(description)) {
        const hasDescription = description.as((d) => !isUndef(d) && d !== null && d !== "");
        parts.push(Show(hasDescription, () => ListboxItemDescription({ instance: item, dataComponent }, description)));
      } else if (description !== "") {
        parts.push(ListboxItemDescription({ instance: item, dataComponent }, description));
      }
    }
    if (!isUndef(indicator) && indicator !== null) {
      parts.push(ListboxItemIndicator({ instance: item, dataComponent }, indicator));
    }
    itemContent = parts;
  }

  return $(
    as,
    {
      ref: mergedRef,
      id: item.id,
      role,
      dataComponent,
      dataPart: DATA_PART_ITEM,
      dataKey: value,
      ...item.dataset,
      ariaSelected,
      ariaDisabled,
      ariaLabel: ariaProps.ariaLabel,
      ariaLabelledBy,
      ariaDescribedBy,
      ariaErrorMessage: ariaProps.ariaErrorMessage,
      tabIndex: item.tabIndex,
      onclick: handleClick,
      onpointerdown: handlePointerDown,
      onpointerup: handlePointerUp,
      onpointermove: handlePointerMove,
      onfocus: handleFocus,
      onkeydown: handleKeyDown,
      ...rest,
    } as SeidrElementProps<T>,
    itemContent,
  );
}
