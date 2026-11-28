import { type SeidrChild, type SeidrElementTagNameMap, SeidrError, unwrapValue } from "@fimbul-works/seidr";
import { Button, type ButtonOptions, type ButtonProps } from "../button.js";
import { DATA_COMPONENT_COLLAPSIBLE, DATA_PART_TRIGGER } from "../constants.js";
import { composeEventHandlers } from "../utils/events.js";
import { combineReactive, orReactive, toARIABoolStrict } from "../utils/reactive.js";
import type { UseCollapsibleResult } from "./types.js";

export interface CollapsibleTriggerOptions<T extends keyof SeidrElementTagNameMap = "button"> extends ButtonOptions<T> {
  /** Explicit instance providing reactive state. */
  instance?: UseCollapsibleResult;
}

export type CollapsibleTriggerProps<T extends keyof SeidrElementTagNameMap = "button"> = CollapsibleTriggerOptions<T> &
  Omit<ButtonProps<T>, "ariaExpanded" | "ariaControls" | "aria-expanded" | "aria-controls">;

/**
 * The button that expands/collapses the collapsible content.
 * Based on WAI-ARIA Disclosure Pattern.
 */
export function CollapsibleTrigger<T extends keyof SeidrElementTagNameMap = "button">(
  props: CollapsibleTriggerProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const { instance: col, disabled, onclick: userOnClick, ...rest } = props;

  if (!col) {
    throw new SeidrError("CollapsibleTrigger requires an instance coordinator");
  }

  const effectiveDisabled = orReactive(disabled, col.isDisabled);

  const ariaControls = combineReactive([col.isOpen, col.contentId], () =>
    unwrapValue(col.isOpen) ? col.contentId() : undefined,
  );

  const handleClick = composeEventHandlers(
    userOnClick,
    () => {
      if (!unwrapValue(effectiveDisabled)) {
        col.toggle();
      }
    },
    { checkDefaultPrevented: true },
  );

  return Button(
    {
      disabled: effectiveDisabled,
      onclick: handleClick,
      ariaExpanded: toARIABoolStrict(col.isOpen),
      ariaControls,
      dataComponent: DATA_COMPONENT_COLLAPSIBLE,
      dataPart: DATA_PART_TRIGGER,
      ...col.dataset,
      ...rest,
    } as ButtonProps<T>,
    children,
  );
}
