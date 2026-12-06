import {
  $,
  composeRefs,
  isRef,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_COMBOBOX, DATA_PART_TRIGGER } from "../constants.js";
import { extractARIAProps } from "../utils/aria.js";
import { composeEventHandlers } from "../utils/events.js";
import { combineReactive, mapReactive, toARIABool, toARIABoolStrict } from "../utils/reactive.js";
import type { ComboboxTriggerProps } from "./types.js";

/**
 * Trigger button that manually toggles the combobox dropdown menu.
 */
export function ComboboxTrigger<T extends keyof SeidrElementTagNameMap = "button">(
  props: ComboboxTriggerProps<T> = {} as ComboboxTriggerProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "button" as T,
    instance: combobox,
    dataComponent = DATA_COMPONENT_COMBOBOX,
    id: userId,
    ref: userRef,
    onpointerdown: userOnPointerDown,
    onclick: userOnClick,
    ...rawRest
  } = props;

  if (!combobox) {
    throw new SeidrError("ComboboxTrigger requires an instance coordinator");
  }

  const [ariaProps, rest] = extractARIAProps(rawRest);

  const mergedRef = isRef(userRef) ? composeRefs(combobox.triggerRef, userRef) : combobox.triggerRef;

  const handlePointerDown = composeEventHandlers<PointerEvent>(
    userOnPointerDown,
    (e) => {
      combobox.handleTriggerPointerDown(e);
    },
    { checkDefaultPrevented: true },
  );

  const handleClick = composeEventHandlers<PointerEvent>(
    userOnClick,
    (e) => {
      combobox.handleTriggerClick(e);
    },
    { checkDefaultPrevented: true },
  );

  const isButton = as === "button";
  const triggerId = userId ?? combobox.triggerId;

  const ariaLabelledBy = combineReactive(
    [ariaProps.ariaLabelledBy, ariaProps.ariaLabel, combobox.formControl.ariaLabelledBy, triggerId],
    () => {
      const customLabelledBy = unwrapValue(ariaProps.ariaLabelledBy);
      const explicitAriaLabel = unwrapValue(ariaProps.ariaLabel);
      const internalLabelId = unwrapValue(combobox.formControl.ariaLabelledBy);
      const tid = unwrapValue(triggerId);

      if (customLabelledBy) {
        return explicitAriaLabel ? `${customLabelledBy} ${tid}` : customLabelledBy;
      }
      if (internalLabelId) {
        return explicitAriaLabel ? `${internalLabelId} ${tid}` : internalLabelId;
      }
      return undefined;
    },
  );

  return $(
    as,
    {
      ...rest,
      ref: mergedRef,
      id: triggerId,
      type: isButton ? "button" : undefined,
      tabIndex: -1,
      ariaLabel: ariaProps.ariaLabel,
      ariaDescribedBy: ariaProps.ariaDescribedBy,
      ariaErrorMessage: ariaProps.ariaErrorMessage,
      ariaHasPopup: "listbox",
      ariaExpanded: toARIABoolStrict(combobox.isOpen),
      ariaControls: mapReactive(combobox.isOpen, (o) => (o ? combobox.listboxId : undefined)),
      ariaLabelledBy,
      ariaDisabled: toARIABool(combobox.isDisabled),
      disabled: isButton ? combobox.isDisabled : undefined,
      dataComponent,
      dataPart: DATA_PART_TRIGGER,
      ...combobox.disclosureDataSet,
      onpointerdown: handlePointerDown,
      onclick: handleClick,
    } as SeidrElementProps<T>,
    children,
  );
}
