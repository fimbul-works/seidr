import { type SeidrChild, type SeidrElementTagNameMap, SeidrError } from "@fimbul-works/seidr";
import { Button, type ButtonProps } from "../button.js";
import { DATA_PART_CLOSE_BUTTON } from "../constants.js";
import { extractARIAProp } from "../utils/aria.js";
import { composeEventHandlers } from "../utils/events.js";
import type { ToastCloseButtonProps } from "./types.js";

/**
 * Button (`data-part="CloseButton"`) that closes the toast when clicked.
 */
export function ToastCloseButton<T extends keyof SeidrElementTagNameMap = "button">(
  props?: ToastCloseButtonProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "button" as T,
    instance: toast,
    dataComponent,
    onclick: userOnClick,
    ...rawRest
  } = props ?? ({} as ToastCloseButtonProps<T>);

  if (!toast) {
    throw new SeidrError("ToastCloseButton requires a Toast instance coordinator");
  }

  const [ariaLabel, rest] = extractARIAProp(rawRest, ["ariaLabel", "aria-label"]);

  const handleClick = composeEventHandlers<PointerEvent>(
    userOnClick,
    () => {
      toast.close();
    },
    { checkDefaultPrevented: true },
  );

  return Button(
    {
      ...rest,
      as,
      ariaLabel: ariaLabel ?? toast.translations.close,
      dataComponent: dataComponent ?? toast.dataComponent,
      dataPart: DATA_PART_CLOSE_BUTTON,
      onclick: handleClick,
    } as ButtonProps<T>,
    children,
  );
}
