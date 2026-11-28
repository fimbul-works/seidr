import type { SeidrChild, SeidrElementTagNameMap } from "@fimbul-works/seidr";
import { DATA_PART_NEXT, DATA_PART_NEXT_WRAPPER } from "../constants.js";
import { renderPaginationNavButton } from "./pagination-nav-button.js";
import type { PaginationNextProps } from "./types.js";

/**
 * PaginationNext is a button that steps to the next page, wrapped in an `<li>`.
 */
export function PaginationNext<T extends keyof SeidrElementTagNameMap = "button">(
  props: PaginationNextProps<T> = {} as PaginationNextProps<T>,
  children?: SeidrChild,
): HTMLLIElement {
  return renderPaginationNavButton(props, children, {
    defaultDataPart: DATA_PART_NEXT,
    wrapperDataPart: DATA_PART_NEXT_WRAPPER,
    defaultAriaLabel: "Next Page",
    defaultLabel: "Next",
    getIsDisabled: (pg) => pg.isNextDisabled,
    onAction: (pg) => pg.next(),
    errorMessage: "PaginationNext requires an instance coordinator",
  });
}
