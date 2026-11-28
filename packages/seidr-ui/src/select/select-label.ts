import { type SeidrChild, type SeidrElementTagNameMap, SeidrError, unwrapValue } from "@fimbul-works/seidr";
import { DATA_COMPONENT_SELECT } from "../constants.js";
import { FormControlLabel, type FormControlLabelProps } from "../form-control/form-control-label.js";
import { composeEventHandlers } from "../utils/events.js";
import type { SelectLabelProps } from "./types.js";

/**
 * Accessible label element for a Select component.
 */
export function SelectLabel<T extends keyof SeidrElementTagNameMap = "span">(
  props: SelectLabelProps<T> = {} as SelectLabelProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "span" as T,
    instance: select,
    dataComponent = DATA_COMPONENT_SELECT,
    onclick: userOnClick,
    ...rest
  } = props;

  if (!select) {
    throw new SeidrError("SelectLabel requires an instance coordinator");
  }

  const handleClick = composeEventHandlers<PointerEvent>(
    userOnClick,
    () => {
      if (!unwrapValue(select.isDisabled)) {
        select.triggerRef()?.focus();
      }
    },
    { checkDefaultPrevented: true },
  );

  return FormControlLabel<T>(
    {
      as,
      instance: select.formControl,
      dataComponent,
      onclick: handleClick,
      ...rest,
    } as FormControlLabelProps<T>,
    children,
  );
}
