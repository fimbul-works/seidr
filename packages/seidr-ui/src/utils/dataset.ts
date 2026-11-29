import { isUndef } from "@fimbul-works/hvat";
import type { DerivedValue } from "@fimbul-works/seidr";
import { type ReactiveBoolean, toDataAttr, toDataAttrInverted } from "./reactive.js";

/**
 * Presence-only HTML `data-*` attribute value (`""` or `undefined`), static or derived.
 */
export type DataAttrValue = "" | undefined | DerivedValue<"" | undefined>;

/**
 * Dataset props for disclosure components (expanded/closed and optional disabled state).
 */
export interface DisclosureDataSet {
  /** Present (`""`) when open, `undefined` when closed. */
  dataExpanded: DataAttrValue;
  /** Present (`""`) when closed, `undefined` when open. */
  dataClosed: DataAttrValue;
  /** Present (`""`) when disabled, `undefined` when enabled. */
  dataDisabled?: DataAttrValue;
}

/**
 * Options for building a selection-state dataset.
 */
export interface SelectionDataSetOptions {
  /** Whether the item is selected. */
  isSelected?: ReactiveBoolean;
  /** Whether the item is highlighted/focused. */
  isHighlighted?: ReactiveBoolean;
  /** Whether the item is disabled. */
  isDisabled?: ReactiveBoolean;
}

/**
 * Dataset props for selectable/highlightable items.
 */
export interface SelectionDataSet {
  /** Present (`""`) when selected. */
  dataSelected?: DataAttrValue;
  /** Present (`""`) when highlighted. */
  dataHighlighted?: DataAttrValue;
  /** Present (`""`) when disabled. */
  dataDisabled?: DataAttrValue;
}

/**
 * Creates `data-expanded`, `data-closed`, and optional `data-disabled` dataset attributes
 * while preserving static inputs without allocating observables.
 *
 * @param {ReactiveBoolean} isOpen - Whether the disclosure is open
 * @param {ReactiveBoolean} [isDisabled] - Optional disabled flag
 * @returns {DisclosureDataSet} Dataset attribute props for `$()`
 */
export function createDisclosureDataSet(isOpen: ReactiveBoolean, isDisabled?: ReactiveBoolean): DisclosureDataSet {
  const dataset: DisclosureDataSet = {
    dataExpanded: toDataAttr(isOpen),
    dataClosed: toDataAttrInverted(isOpen),
  };

  if (!isUndef(isDisabled)) {
    dataset.dataDisabled = toDataAttr(isDisabled);
  }

  return dataset;
}

/**
 * Creates `data-selected`, `data-highlighted`, and `data-disabled` dataset attributes
 * for only the provided options, preserving static inputs without allocating observables.
 *
 * @param {SelectionDataSetOptions} options - Selection state flags
 * @returns {SelectionDataSet} Dataset attribute props for `$()`
 */
export function createSelectionDataSet(options: SelectionDataSetOptions = {}): SelectionDataSet {
  const dataset: SelectionDataSet = {};

  if (!isUndef(options.isSelected)) {
    dataset.dataSelected = toDataAttr(options.isSelected);
  }

  if (!isUndef(options.isHighlighted)) {
    dataset.dataHighlighted = toDataAttr(options.isHighlighted);
  }

  if (!isUndef(options.isDisabled)) {
    dataset.dataDisabled = toDataAttr(options.isDisabled);
  }

  return dataset;
}
