import { type SeidrChild, type SeidrElementTagNameMap, SeidrError, unwrapValue } from "@fimbul-works/seidr";
import { DATA_COMPONENT_COMBOBOX } from "../constants.js";
import { FormControlLabel, type FormControlLabelProps } from "../form-control/form-control-label.js";
import { composeEventHandlers } from "../utils/events.js";
import type { ComboboxLabelProps } from "./types.js";

/**
 * Accessible label element for a Combobox component.
 * Delegates to `FormControlLabel` for ID registration, `htmlFor` wiring, and dataset attributes.
 */
export function ComboboxLabel<T extends keyof SeidrElementTagNameMap = "label">(
  props: ComboboxLabelProps<T> = {} as ComboboxLabelProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "label" as T,
    instance: combobox,
    dataComponent = DATA_COMPONENT_COMBOBOX,
    onclick: userOnClick,
    ...rest
  } = props;

  if (!combobox) {
    throw new SeidrError("ComboboxLabel requires an instance coordinator");
  }

  const handleClick = composeEventHandlers<PointerEvent>(
    userOnClick,
    () => {
      if (!unwrapValue(combobox.isDisabled)) {
        combobox.inputRef()?.focus();
      }
    },
    { checkDefaultPrevented: true },
  );

  return FormControlLabel<T>(
    {
      as,
      instance: combobox.formControl,
      dataComponent,
      onclick: handleClick,
      ...rest,
    } as FormControlLabelProps<T>,
    children,
  );
}
