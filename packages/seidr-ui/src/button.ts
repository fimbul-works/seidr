import { isUndef } from "@fimbul-works/hvat";
import {
  $,
  type ARIARole,
  type ObservableValue,
  type ReactiveARIAValue,
  type ReactiveValue,
  resolvePropsAndChildren,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_BUTTON } from "./constants.js";
import { composeEventHandlers } from "./utils/events.js";
import { mapReactive, toARIABool, toDataAttr } from "./utils/reactive.js";

const BUTTON_INPUT_TYPES = new Set(["button", "color", "file", "image", "reset", "submit"]);

/**
 * Checks whether an element tag with the given type is a native button.
 */
function isNativeButton(tagName: string, type?: string): boolean {
  const tag = tagName.toLowerCase();
  if (tag === "button") return true;
  if (tag === "input" && type) return BUTTON_INPUT_TYPES.has(type);
  return false;
}

export interface ButtonOptions<T extends keyof SeidrElementTagNameMap = "button"> {
  /**
   * The HTML element tag name to render.
   * @default "button"
   */
  as?: T;

  /**
   * The role of the button.
   * @default "button"
   */
  role?: ReactiveARIAValue<ARIARole>;

  /**
   * The tab index of the button.
   */
  tabIndex?: ReactiveValue<number> | ObservableValue<number | undefined>;

  /**
   * Whether the button is disabled.
   */
  disabled?: ReactiveValue<boolean>;

  /**
   * The type attribute when rendered as a button or input.
   * @default "button"
   */
  type?: ReactiveValue<string>;
}

export type ButtonProps<T extends keyof SeidrElementTagNameMap = "button"> = ButtonOptions<T> &
  Omit<SeidrElementProps<T>, "disabled" | "type" | "role" | "tabIndex">;

/**
 * Button enables users to trigger an action or event, such as submitting a form,
 * opening a dialog, canceling an action, or performing a delete operation.
 * Based on the WAI-ARIA Button Pattern.
 */
export function Button<T extends keyof SeidrElementTagNameMap = "button">(
  children?: SeidrChild,
): SeidrElementTagNameMap[T];
export function Button<T extends keyof SeidrElementTagNameMap = "button">(
  props: ButtonProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T];
export function Button<T extends keyof SeidrElementTagNameMap = "button">(
  propsOrChildren?: ButtonProps<T> | SeidrChild,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const [props, content] = resolvePropsAndChildren<ButtonProps<T>>(propsOrChildren, children);
  const {
    as = "button" as T,
    type = "button",
    disabled,
    role,
    tabIndex,
    onclick: userOnClick,
    onkeydown: userOnKeyDown,
    onkeyup: userOnKeyUp,
    ...rest
  } = props;

  const isDisabled = () => Boolean(unwrapValue(disabled));
  const native = isNativeButton(as as string, unwrapValue(type));

  const onclick = function (this: GlobalEventHandlers, e: PointerEvent) {
    if (isDisabled()) {
      e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }
    unwrapValue(userOnClick)?.call(this, e);
  };

  return $(
    as,
    {
      dataComponent: DATA_COMPONENT_BUTTON,
      ...rest,
      onclick,
      ...(native
        ? {
            type,
            disabled,
            ...(!isUndef(role) ? { role } : {}),
            ...(!isUndef(tabIndex) ? { tabIndex } : {}),
            dataDisabled: toDataAttr(disabled),
            onkeydown: userOnKeyDown,
            onkeyup: userOnKeyUp,
          }
        : {
            role: role ?? "button",
            tabIndex: tabIndex ?? mapReactive(disabled, (d) => (d ? undefined : 0)),
            ariaDisabled: toARIABool(disabled),
            dataDisabled: toDataAttr(disabled),
            onkeydown: composeEventHandlers(
              userOnKeyDown,
              (e: KeyboardEvent) => {
                if (isDisabled()) return;
                if (e.key === "Enter") {
                  e.preventDefault();
                  (e.currentTarget as HTMLElement).click();
                } else if (e.key === " ") {
                  e.preventDefault();
                }
              },
              { checkDefaultPrevented: true },
            ),
            onkeyup: composeEventHandlers(
              userOnKeyUp,
              (e: KeyboardEvent) => {
                if (isDisabled()) return;
                if (e.key === " ") {
                  e.preventDefault();
                  (e.currentTarget as HTMLElement).click();
                }
              },
              { checkDefaultPrevented: true },
            ),
          }),
    } as SeidrElementProps<T>,
    content,
  );
}
