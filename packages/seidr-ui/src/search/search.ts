import { isUndef } from "@fimbul-works/hvat";
import { createComponent, type SeidrChild, type SeidrElementTagNameMap } from "@fimbul-works/seidr";
import { createSearch } from "./create-search.js";
import type { SearchProps } from "./types.js";

/**
 * All-in-one headless Search component (Tier 1).
 *
 * Automatically provides accessible search markup, debounced async callbacks,
 * loading indicator, empty results fallback (rendered as a valid sibling of Listbox),
 * FormControl wiring, and hidden `<select>` form integration.
 */
export const Search = createComponent(function Search<Option = unknown, OptGroup = unknown>(
  props: SearchProps<Option, OptGroup>,
): SeidrElementTagNameMap["div"] {
  const {
    label,
    description,
    errorMessage,
    indicator,
    loadingIndicator,
    itemIndicator,
    noResult,
    labelProps,
    descriptionProps,
    errorMessageProps,
    inputProps,
    triggerProps,
    iconProps,
    indicatorProps,
    noResultProps,
    controlProps,
    portalProps,
    contentProps,
    listboxProps,
    rootProps,
    hiddenSelectProps,
    itemProps,
    ...options
  } = props;

  const search = createSearch<Option, OptGroup>(options);

  const indicatorChild = search.Indicator(
    { loadingComponent: loadingIndicator, ...indicatorProps },
    !isUndef(indicator) ? indicator : search.Icon(iconProps),
  );

  const contentChildren: SeidrChild[] = [
    search.Listbox(listboxProps, [search.List(search.displayedOptions, { indicator: itemIndicator, itemProps })]),
  ];
  if (!isUndef(noResult)) {
    contentChildren.push(search.NoResult(noResultProps, noResult));
  }

  const contentEl = search.Content(contentProps, contentChildren);
  const shouldPortal = options.portal ?? Boolean(options.portalTarget);
  const dropdown = shouldPortal
    ? search.Portal({ target: options.portalTarget, ...portalProps }, contentEl)
    : contentEl;

  const children: SeidrChild[] = [];
  if (!isUndef(label)) {
    children.push(search.Label(labelProps, label));
  }
  children.push(
    search.Control(controlProps, [search.Input(inputProps), search.Trigger(triggerProps, [indicatorChild])]),
  );
  children.push(dropdown);
  if (!isUndef(description)) {
    children.push(search.Description(descriptionProps, description));
  }
  if (!isUndef(errorMessage)) {
    children.push(search.ErrorMessage(errorMessageProps, errorMessage));
  }
  children.push(search.HiddenSelect(hiddenSelectProps));

  return search.Root(rootProps, children);
}, "Search");
