import {
  type ObservableValue,
  type ReactiveValue,
  resolvePropsAndChildren,
  type SeidrChild,
  type SeidrElementTagNameMap,
} from "@fimbul-works/seidr";
import { Button, type ButtonOptions, type ButtonProps } from "../button.js";
import { DATA_COMPONENT_TOGGLE_BUTTON } from "../constants.js";
import { type UseToggleStateResult, useToggleState } from "../hooks/use-toggle-state.js";
import { composeEventHandlers } from "../utils/events.js";
import { toARIABoolStrict, toDataAttr } from "../utils/reactive.js";

export interface ToggleButtonRootState {
  /** The reactive pressed state Value (derived read-only). */
  pressed: ObservableValue<boolean>;
  /** Direct access to the underlying toggle state instance. */
  state: UseToggleStateResult;
}

export type ToggleButtonRenderContent = (state: ToggleButtonRootState) => SeidrChild;

export interface ToggleButtonRootOptions<T extends keyof SeidrElementTagNameMap = "button"> extends ButtonOptions<T> {
  /** The controlled pressed state of the toggle button. */
  pressed?: ReactiveValue<boolean>;

  /** The default pressed state when initially rendered (uncontrolled). */
  defaultPressed?: boolean;

  /** Event handler called when the pressed state of the toggle button changes. */
  onChange?: (pressed: boolean) => void;

  /**
   * Optional render function to dynamically construct button content based on internal state.
   * Kept as a separate named prop to prevent collisions with standard SeidrChild functions.
   */
  renderContent?: ToggleButtonRenderContent;
}

export type ToggleButtonRootProps<T extends keyof SeidrElementTagNameMap = "button"> = ToggleButtonRootOptions<T> &
  Omit<ButtonProps<T>, "ariaPressed" | "dataPressed" | "onChange">;

/**
 * ToggleButton is a two-state button that allows users to toggle a selection on or off.
 * Based on the WAI-ARIA Button Pattern (aria-pressed).
 */
export function ToggleButton<T extends keyof SeidrElementTagNameMap = "button">(
  children?: SeidrChild,
): SeidrElementTagNameMap[T];
export function ToggleButton<T extends keyof SeidrElementTagNameMap = "button">(
  props?: ToggleButtonRootProps<T> | null,
  children?: SeidrChild,
): SeidrElementTagNameMap[T];
export function ToggleButton<T extends keyof SeidrElementTagNameMap = "button">(
  propsOrChildren?: ToggleButtonRootProps<T> | SeidrChild | null,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const [props, content] = resolvePropsAndChildren<ToggleButtonRootProps<T>>(propsOrChildren, children);
  const { pressed, defaultPressed, onChange, disabled, renderContent, onclick: userOnClick, ...rest } = props;

  const state = useToggleState({
    isSelected: pressed,
    defaultIsSelected: defaultPressed,
    onSelectedChange: onChange,
    isDisabled: disabled,
  });

  const isPressed = state.isSelected;

  const onclick = composeEventHandlers(
    userOnClick,
    () => {
      state.toggle();
    },
    { checkDefaultPrevented: true },
  );

  const resolvedChildren = renderContent ? renderContent({ pressed: isPressed, state }) : content;

  return Button<T>(
    {
      dataComponent: DATA_COMPONENT_TOGGLE_BUTTON,
      ...rest,
      disabled,
      ariaPressed: toARIABoolStrict(isPressed),
      dataPressed: toDataAttr(isPressed),
      onclick,
    } as ButtonProps<T>,
    resolvedChildren,
  );
}
