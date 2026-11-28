import type { SeidrChild, SeidrElementTagNameMap } from "@fimbul-works/seidr";
import { DATA_PART_PREVIOUS, DATA_PART_PREVIOUS_WRAPPER } from "../constants.js";
import { renderPaginationNavButton } from "./pagination-nav-button.js";
import type { PaginationPreviousProps } from "./types.js";

/**
 * PaginationPrevious is a button that steps to the previous page, wrapped in an `<li>`.
 */
export function PaginationPrevious<T extends keyof SeidrElementTagNameMap = "button">(
  props: PaginationPreviousProps<T> = {} as PaginationPreviousProps<T>,
  children?: SeidrChild,
): HTMLLIElement {
  return renderPaginationNavButton(props, children, {
    defaultDataPart: DATA_PART_PREVIOUS,
    wrapperDataPart: DATA_PART_PREVIOUS_WRAPPER,
    defaultAriaLabel: "Previous Page",
    defaultLabel: "Previous",
    getIsDisabled: (pg) => pg.isPreviousDisabled,
    onAction: (pg) => pg.previous(),
    errorMessage: "PaginationPrevious requires an instance coordinator",
  });
}
