import { isUndef } from "@fimbul-works/hvat";
import { createComponent, type SeidrElementTagNameMap } from "@fimbul-works/seidr";
import { createSelect } from "./create-select.js";
import type { SelectProps } from "./types.js";

/**
 * All-in-One accessible Select component factory (Tier 1).
 */
function SelectFactory<Option = unknown, OptGroup = unknown>(
  props: SelectProps<Option, OptGroup> = {},
): SeidrElementTagNameMap["div"] {
  const {
    label,
    description,
    errorMessage,
    indicator = "✓",
    placeholder,
    options,
    portal,
    portalTarget,
    portalProps,
    rootProps,
    labelProps,
    triggerProps,
    valueProps,
    iconProps,
    contentProps,
    listboxProps,
    itemProps,
    descriptionProps,
    errorMessageProps,
    hiddenSelectProps,
    ...selectOptions
  } = props;

  const sel = createSelect<Option, OptGroup>({
    placeholder,
    options,
    portalTarget,
    ...selectOptions,
  });

  const contentEl = sel.Content(contentProps, [
    sel.Listbox(listboxProps, [
      sel.List(sel.normalizedOptions, {
        indicator,
        itemProps,
      }),
    ]),
  ]);

  const shouldPortal = portal ?? Boolean(portalTarget ?? portalProps?.target ?? portalProps?.mount);
  const renderedContent = shouldPortal
    ? sel.Portal({ target: portalTarget, ...portalProps, portal: true }, contentEl)
    : contentEl;

  return sel.Root(rootProps, [
    !isUndef(label) ? sel.Label(labelProps, label) : null,
    sel.Trigger(triggerProps, [sel.Value(valueProps), sel.Icon(iconProps)]),
    renderedContent,
    sel.HiddenSelect(hiddenSelectProps),
    !isUndef(description) ? sel.Description(descriptionProps, description) : null,
    !isUndef(errorMessage) ? sel.ErrorMessage(errorMessageProps, errorMessage) : null,
  ]);
}

/**
 * Accessible Select component (`role="group"`, Tier 1).
 */
export const Select = createComponent(SelectFactory, "Select");
