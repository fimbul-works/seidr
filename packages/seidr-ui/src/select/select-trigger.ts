import { isTruthy, isUndef } from "@fimbul-works/hvat";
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
import { DATA_COMPONENT_SELECT, DATA_PART_TRIGGER } from "../constants.js";
import { combineARIADescribedBy, extractARIAProps } from "../utils/aria.js";
import { composeEventHandlers } from "../utils/events.js";
import { combineReactive, toARIABool, toARIABoolStrict } from "../utils/reactive.js";
import type { SelectTriggerProps } from "./types.js";

/**
 * Trigger activator button element for a Select dropdown.
 */
export function SelectTrigger<T extends keyof SeidrElementTagNameMap = "button">(
  props: SelectTriggerProps<T> = {} as SelectTriggerProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "button" as T,
    instance: select,
    dataComponent = DATA_COMPONENT_SELECT,
    id: userId,
    ref: userRef,
    onkeydown: userOnKeyDown,
    onpointerdown: userOnPointerDown,
    onclick: userOnClick,
    ...rawRest
  } = props;

  if (!select) {
    throw new SeidrError("SelectTrigger requires an instance coordinator");
  }

  const [ariaProps, rest] = extractARIAProps(rawRest);

  const resolvedId = userId ?? select.triggerId;
  if (!isUndef(userId)) {
    const unregisterField = select.formControl.registerField(resolvedId);
    if (getComponentScope()) {
      onUnmounted(unregisterField);
    }
  }

  const internalRef = createRef<SeidrElementTagNameMap[T]>();
  const mergedRef = isRef(userRef) ? composeRefs(internalRef, userRef) : internalRef;

  internalRef.bind((el) => {
    select.triggerRef(el);
  });

  if (getComponentScope()) {
    onUnmounted(() => {
      select.triggerRef(null);
      if (isRef(userRef)) {
        userRef(null);
      }
    });
  }

  const handleKeyDown = composeEventHandlers<KeyboardEvent>(
    userOnKeyDown,
    (e) => {
      select.handleTriggerKeyDown(e);
    },
    { checkDefaultPrevented: true },
  );

  const handlePointerDown = composeEventHandlers<PointerEvent>(
    userOnPointerDown,
    (e) => {
      select.handleTriggerPointerDown(e);
    },
    { checkDefaultPrevented: true },
  );

  const handleClick = composeEventHandlers<PointerEvent>(
    userOnClick,
    (e) => {
      select.handleTriggerClick(e);
    },
    { checkDefaultPrevented: true },
  );

  const ariaLabelledBy = combineReactive(
    [ariaProps.ariaLabelledBy, ariaProps.ariaLabel, select.formControl.labelId, select.registeredValueId, resolvedId],
    () => {
      const customLabelledBy = unwrapValue(ariaProps.ariaLabelledBy);
      const explicitLabel = unwrapValue(ariaProps.ariaLabel);
      const labelIdVal = select.formControl.labelId();
      const valueIdVal = select.registeredValueId();
      const triggerIdVal = unwrapValue(resolvedId);

      const parts = [
        customLabelledBy,
        labelIdVal,
        explicitLabel != null && (customLabelledBy || labelIdVal || valueIdVal) ? triggerIdVal : undefined,
        valueIdVal,
      ].filter(isTruthy);

      return parts.length > 0 ? parts.join(" ") : undefined;
    },
  );

  const ariaDescribedBy = combineARIADescribedBy({
    ariaDescribedBy: ariaProps.ariaDescribedBy,
    internalDescribedBy: select.formControl.ariaDescribedBy,
  });

  const isButton = as === "button";

  return $(
    as,
    {
      ref: mergedRef,
      id: resolvedId,
      type: isButton ? "button" : undefined,
      disabled: isButton ? select.isDisabled : undefined,
      dataComponent,
      dataPart: DATA_PART_TRIGGER,
      ariaHasPopup: "listbox",
      ariaExpanded: toARIABoolStrict(select.isOpen),
      ariaControls: select.listboxId,
      ariaDisabled: isButton ? undefined : toARIABool(select.isDisabled),
      ariaInvalid: toARIABool(select.isInvalid),
      ariaLabel: ariaProps.ariaLabel,
      ariaLabelledBy,
      ariaDescribedBy,
      ariaErrorMessage: ariaProps.ariaErrorMessage,
      ...select.dataset,
      onkeydown: handleKeyDown,
      onpointerdown: handlePointerDown,
      onclick: handleClick,
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
