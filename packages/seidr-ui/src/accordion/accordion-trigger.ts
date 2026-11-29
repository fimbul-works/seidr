import {
  composeRefs,
  createRef,
  getComponentScope,
  isObservable,
  isRef,
  onUnmounted,
  type Ref,
  type SeidrChild,
  type SeidrElementTagNameMap,
  SeidrError,
  unwrapValue,
} from "@fimbul-works/seidr";
import { Button, type ButtonOptions, type ButtonProps } from "../button.js";
import { DATA_COMPONENT_ACCORDION, DATA_PART_TRIGGER } from "../constants.js";
import { composeEventHandlers } from "../utils/events.js";
import { combineReactive, orReactive, toARIABool, toARIABoolStrict } from "../utils/reactive.js";
import type { AccordionItemInstance } from "./types.js";
import { isUndef } from "@fimbul-works/hvat";

export interface AccordionTriggerOptions<T extends keyof SeidrElementTagNameMap = "button"> extends ButtonOptions<T> {
  /** Explicit item coordinator instance. */
  instance?: AccordionItemInstance;
}

export type AccordionTriggerProps<T extends keyof SeidrElementTagNameMap = "button"> = AccordionTriggerOptions<T> &
  Omit<ButtonProps<T>, "ariaExpanded" | "ariaControls" | "aria-expanded" | "aria-controls">;

/**
 * Interactive trigger button that toggles the accordion item's open/collapsed state.
 * Implements arrow key roving focus navigation across accordion triggers.
 */
export function AccordionTrigger<T extends keyof SeidrElementTagNameMap = "button">(
  props: AccordionTriggerProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "button" as T,
    instance,
    ref: userRef,
    onclick: userOnClick,
    onkeydown: userOnKeyDown,
    id: customId,
    disabled,
    ...rest
  } = props;

  if (!instance) {
    throw new SeidrError("AccordionTrigger requires an instance coordinator");
  }

  if (!isUndef(customId)) {
    if (isObservable<string>(customId)) {
      customId.bind((val) => (val ? instance.registerTriggerId(val) : undefined));
    } else {
      const unregister = instance.registerTriggerId(customId);
      if (getComponentScope()) {
        onUnmounted(unregister);
      }
    }
  }

  const effectiveDisabled = orReactive(disabled, instance.isDisabled);

  const triggerRef = createRef<SeidrElementTagNameMap[T], Ref<SeidrElementTagNameMap[T]>>();

  triggerRef.bind((el) => {
    if (el) {
      return instance.accordion.registerTrigger(instance.value, el, effectiveDisabled);
    }
  });

  const effectiveRef = isRef(userRef)
    ? composeRefs<SeidrElementTagNameMap[T]>(triggerRef, userRef as Ref<SeidrElementTagNameMap[T]>)
    : triggerRef;

  const handleClick = composeEventHandlers(
    userOnClick,
    () => {
      if (!unwrapValue(effectiveDisabled)) {
        instance.toggle();
      }
    },
    { checkDefaultPrevented: true },
  );

  const handleKeyDown = composeEventHandlers(
    userOnKeyDown,
    (e: KeyboardEvent) => {
      instance.accordion.handleKeyDown(e, instance.value);
    },
    { checkDefaultPrevented: true },
  );

  const ariaControls = combineReactive([instance.isOpen, instance.contentId], () =>
    unwrapValue(instance.isOpen) ? instance.contentId() : undefined,
  );

  return Button(
    {
      as,
      id: customId ?? instance.triggerId,
      ref: effectiveRef,
      onclick: handleClick,
      onkeydown: handleKeyDown,
      ariaExpanded: toARIABoolStrict(instance.isOpen),
      ariaControls,
      ariaDisabled: toARIABool(effectiveDisabled),
      disabled: effectiveDisabled,
      dataComponent: DATA_COMPONENT_ACCORDION,
      dataPart: DATA_PART_TRIGGER,
      dataKey: instance.value,
      ...instance.dataset,
      ...rest,
    } as ButtonProps<T>,
    children,
  );
}
