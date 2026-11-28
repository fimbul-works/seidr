import { isUndef } from "@fimbul-works/hvat";
import { createComponent, type SeidrChild, type SeidrElementTagNameMap } from "@fimbul-works/seidr";
import { createCombobox } from "./create-combobox.js";
import type { ComboboxProps } from "./types.js";

/**
 * All-in-one headless Combobox component (Tier 1).
 *
 * Automatically provides accessible markup, reactive filtering, Popper positioning,
 * FormControl wiring, and hidden native `<select>` form integration.
 */
export const Combobox = createComponent(function Combobox<Option = unknown, OptGroup = unknown>(
  props: ComboboxProps<Option, OptGroup>,
): SeidrElementTagNameMap["div"] {
  const {
    label,
    description,
    errorMessage,
    indicator,
    labelProps,
    descriptionProps,
    errorMessageProps,
    inputProps,
    triggerProps,
    iconProps,
    controlProps,
    portalProps,
    contentProps,
    listboxProps,
    rootProps,
    hiddenSelectProps,
    itemProps,
    ...options
  } = props;

  const cb = createCombobox<Option, OptGroup>(options);

  const contentEl = cb.Content(contentProps, [
    cb.Listbox(listboxProps, [cb.List(cb.displayedOptions, { indicator, itemProps })]),
  ]);

  const shouldPortal = options.portal ?? Boolean(options.portalTarget);
  const dropdown = shouldPortal ? cb.Portal({ target: options.portalTarget, ...portalProps }, contentEl) : contentEl;

  const children: SeidrChild[] = [];
  if (!isUndef(label)) {
    children.push(cb.Label(labelProps, label));
  }
  children.push(cb.Control(controlProps, [cb.Input(inputProps), cb.Trigger(triggerProps, [cb.Icon(iconProps)])]));
  children.push(dropdown);
  if (!isUndef(description)) {
    children.push(cb.Description(descriptionProps, description));
  }
  if (!isUndef(errorMessage)) {
    children.push(cb.ErrorMessage(errorMessageProps, errorMessage));
  }
  children.push(cb.HiddenSelect(hiddenSelectProps));

  return cb.Root(rootProps, children);
}, "Combobox");
