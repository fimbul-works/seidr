import {
  $,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_DIALOG, DATA_PART_CLOSE_BUTTON } from "../constants.js";
import { extractARIAProp } from "../utils/aria.js";
import { composeEventHandlers } from "../utils/events.js";
import type { DialogCloseButtonProps } from "./types.js";

/**
 * Button element that closes the Dialog when clicked.
 */
export function DialogCloseButton<T extends keyof SeidrElementTagNameMap = "button">(
  props: DialogCloseButtonProps<T> = {} as DialogCloseButtonProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "button" as T,
    instance: dialog,
    dataComponent = DATA_COMPONENT_DIALOG,
    type,
    onclick: userOnClick,
    ...rawRest
  } = props;

  if (!dialog) {
    throw new SeidrError("DialogCloseButton requires an instance coordinator");
  }

  const [ariaLabel, rest] = extractARIAProp(rawRest, ["aria-label", "ariaLabel"]);

  const handleClick = composeEventHandlers<PointerEvent>(
    userOnClick,
    () => {
      dialog.close();
    },
    { checkDefaultPrevented: true },
  );

  return $(
    as,
    {
      type: as === "button" ? (type ?? "button") : type,
      ariaLabel: ariaLabel ?? "Close",
      dataComponent,
      dataPart: DATA_PART_CLOSE_BUTTON,
      ...dialog.dataset,
      onclick: handleClick,
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
