import { createValue, type Value } from "@fimbul-works/seidr";
import { createSelectionDataSet } from "../utils/dataset.js";
import { orReactive } from "../utils/reactive.js";
import { createSlotIdRegistrar } from "../utils/slot-id.js";
import type { UseListboxItemOptions, UseListboxItemResult, UseListboxResult } from "./types.js";

/**
 * Headless hook managing state, accessibility attributes, and identifiers
 * for an individual Listbox option item.
 */
export function useListboxItem(listbox: UseListboxResult, options: UseListboxItemOptions): UseListboxItemResult {
  const { value, textValue } = options;
  const id = options.id ?? `${listbox.id}-item-${value}`;
  const labelId: Value<string | undefined> = createValue<string | undefined>(undefined, { hydrate: false });
  const descriptionId: Value<string | undefined> = createValue<string | undefined>(undefined, { hydrate: false });

  const isDisabled = orReactive(listbox.isDisabled, options.disabled);
  const isSelected = listbox.isSelected(value);
  const isHighlighted = listbox.isHighlighted(value);
  const tabIndex = listbox.getItemTabIndex(value, isDisabled);
  const dataset = createSelectionDataSet({ isSelected, isHighlighted, isDisabled });

  const registerLabelId = createSlotIdRegistrar(labelId);
  const registerDescriptionId = createSlotIdRegistrar(descriptionId);

  return {
    id,
    value,
    textValue,
    isSelected,
    isHighlighted,
    isDisabled,
    tabIndex,
    dataset,
    labelId,
    descriptionId,
    registerLabelId,
    registerDescriptionId,
    listbox,
  };
}
