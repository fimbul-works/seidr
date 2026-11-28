import {
  $,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_POPOVER, DATA_PART_CLOSE_BUTTON } from "../constants.js";
import { extractARIAProp } from "../utils/aria.js";
import { composeEventHandlers } from "../utils/events.js";
import type { PopoverCloseButtonProps } from "./types.js";

/**
 * The button that closes the popover.
 */
export function PopoverCloseButton<T extends keyof SeidrElementTagNameMap = "button">(
  props: PopoverCloseButtonProps<T> = {} as PopoverCloseButtonProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "button" as T,
    instance: popover,
    dataComponent = DATA_COMPONENT_POPOVER,
    type,
    onclick: userOnClick,
    ...rawRest
  } = props;

  if (!popover) {
    throw new SeidrError("PopoverCloseButton requires an instance coordinator");
  }

  const [ariaLabel, rest] = extractARIAProp(rawRest, ["aria-label", "ariaLabel"]);

  const handleClick = composeEventHandlers<PointerEvent>(
    userOnClick,
    () => {
      popover.close();
    },
    { checkDefaultPrevented: true },
  );

  return $(
    as,
    {
      type: as === "button" ? (type ?? "button") : type,
      ariaLabel: ariaLabel ?? "Dismiss",
      dataComponent,
      dataPart: DATA_PART_CLOSE_BUTTON,
      ...popover.dataset,
      onclick: handleClick,
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
