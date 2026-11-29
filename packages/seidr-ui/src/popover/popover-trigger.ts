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
import { DATA_COMPONENT_POPOVER, DATA_PART_TRIGGER } from "../constants.js";
import { composeEventHandlers } from "../utils/events.js";
import { combineReactive, mapReactive, toARIABool, toARIABoolStrict, toDataAttr } from "../utils/reactive.js";
import type { PopoverTriggerProps } from "./types.js";
import { isUndef } from "@fimbul-works/hvat";

/**
 * Trigger element that opens/toggles the popover when clicked.
 */
export function PopoverTrigger<T extends keyof SeidrElementTagNameMap = "button">(
  props: PopoverTriggerProps<T> = {} as PopoverTriggerProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "button" as T,
    instance: popover,
    dataComponent = DATA_COMPONENT_POPOVER,
    type,
    disabled: disabledProp,
    ref: userRef,
    onclick: userOnClick,
    ...rest
  } = props;

  if (!popover) {
    throw new SeidrError("PopoverTrigger requires an instance coordinator");
  }

  const internalRef = createRef<HTMLElement>();
  const mergedRef = isRef(userRef) ? composeRefs(internalRef, userRef) : internalRef;

  internalRef.bind((el) => {
    popover.triggerRef(el);
  });

  if (getComponentScope()) {
    onUnmounted(() => {
      popover.triggerRef(null);
      if (isRef(userRef)) {
        userRef(null);
      }
    });
  }

  const isDisabled: ReactiveValue<boolean> = isUndef(disabledProp) ? false : mapReactive(disabledProp, Boolean);

  const composedClick = composeEventHandlers<PointerEvent>(
    userOnClick,
    () => {
      popover.toggle();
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

  const ariaControls = combineReactive([popover.isOpen, popover.contentId], () =>
    popover.isOpen() ? popover.contentId() : undefined,
  );

  return $(
    as,
    {
      ref: mergedRef,
      type: as === "button" ? (type ?? "button") : type,
      ...(as === "button" ? { disabled: isDisabled } : { ariaDisabled: toARIABool(isDisabled) }),
      ariaHasPopup: "dialog",
      ariaExpanded: toARIABoolStrict(popover.isOpen),
      ariaControls,
      dataComponent,
      dataPart: DATA_PART_TRIGGER,
      ...popover.dataset,
      dataDisabled: toDataAttr(isDisabled),
      onclick: handleClick,
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
