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
import { DATA_COMPONENT_DIALOG, DATA_PART_TRIGGER } from "../constants.js";
import { composeEventHandlers } from "../utils/events.js";
import { combineReactive, mapReactive, toARIABool, toARIABoolStrict, toDataAttr } from "../utils/reactive.js";
import type { DialogTriggerProps } from "./types.js";
import { isUndef } from "@fimbul-works/hvat";

/**
 * Trigger element that opens the Dialog when clicked.
 */
export function DialogTrigger<T extends keyof SeidrElementTagNameMap = "button">(
  props: DialogTriggerProps<T> = {} as DialogTriggerProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "button" as T,
    instance: dialog,
    dataComponent = DATA_COMPONENT_DIALOG,
    type,
    disabled: disabledProp,
    ref: userRef,
    onclick: userOnClick,
    ...rest
  } = props;

  if (!dialog) {
    throw new SeidrError("DialogTrigger requires an instance coordinator");
  }

  const internalRef = createRef<HTMLElement>();
  const mergedRef = isRef(userRef) ? composeRefs(internalRef, userRef) : internalRef;

  internalRef.bind((el) => {
    dialog.triggerRef(el);
  });

  if (getComponentScope()) {
    onUnmounted(() => {
      dialog.triggerRef(null);
      if (isRef(userRef)) {
        userRef(null);
      }
    });
  }

  const isDisabled: ReactiveValue<boolean> = isUndef(disabledProp) ? false : mapReactive(disabledProp, Boolean);

  const composedClick = composeEventHandlers<PointerEvent>(
    userOnClick,
    () => {
      dialog.toggle();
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

  const ariaControls = combineReactive([dialog.isOpen, dialog.contentId], () =>
    dialog.isOpen() ? dialog.contentId() : undefined,
  );

  return $(
    as,
    {
      ref: mergedRef,
      type: as === "button" ? (type ?? "button") : type,
      ...(as === "button" ? { disabled: isDisabled } : { ariaDisabled: toARIABool(isDisabled) }),
      ariaHasPopup: "dialog",
      ariaExpanded: toARIABoolStrict(dialog.isOpen),
      ariaControls,
      dataComponent,
      dataPart: DATA_PART_TRIGGER,
      ...dialog.dataset,
      dataDisabled: toDataAttr(isDisabled),
      onclick: handleClick,
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
