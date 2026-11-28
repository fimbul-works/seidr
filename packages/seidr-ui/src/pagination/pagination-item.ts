import {
  $,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_PAGINATION, DATA_PART_ITEM, DATA_PART_ITEM_WRAPPER } from "../constants.js";
import { extractARIAProp } from "../utils/aria.js";
import { composeEventHandlers } from "../utils/events.js";
import { mapReactive, toARIABool, toDataAttr } from "../utils/reactive.js";
import type { PaginationItemProps } from "./types.js";

/**
 * PaginationItem represents a single page button wrapped inside an `<li>`.
 */
export function PaginationItem<T extends keyof SeidrElementTagNameMap = "button">(
  props: PaginationItemProps<T>,
  children?: SeidrChild,
): HTMLLIElement {
  const {
    as = "button" as T,
    instance: pg,
    page,
    key: _key,
    dataComponent = DATA_COMPONENT_PAGINATION,
    dataPart = DATA_PART_ITEM,
    onclick,
    ...rest
  } = props;

  if (!pg) {
    throw new SeidrError("PaginationItem requires an instance coordinator");
  }

  const [userAriaLabel, cleanRest] = extractARIAProp(rest, ["aria-label", "ariaLabel"]);
  const isCurrent = mapReactive(pg.page, (p) => p === page);

  const handleClick = composeEventHandlers(
    onclick,
    () => {
      if (!unwrapValue(pg.isDisabled)) {
        pg.setPage(page);
      }
    },
    { checkDefaultPrevented: true },
  );

  const button = $(
    as,
    {
      type: as === "button" ? "button" : undefined,
      ariaCurrent: mapReactive(isCurrent, (cur) => (cur ? "page" : undefined)),
      ariaLabel: userAriaLabel ?? `Page ${page}`,
      dataCurrent: toDataAttr(isCurrent),
      disabled: as === "button" ? pg.isDisabled : undefined,
      ariaDisabled: toARIABool(pg.isDisabled),
      dataDisabled: toDataAttr(pg.isDisabled),
      dataComponent,
      dataPart,
      onclick: handleClick,
      ...cleanRest,
    } as SeidrElementProps<T>,
    children ?? String(page),
  );

  return $(
    "li",
    {
      dataComponent,
      dataPart: DATA_PART_ITEM_WRAPPER,
    },
    button,
  );
}
