import { isValue, List, type SeidrChild, SeidrError } from "@fimbul-works/seidr";
import { PaginationEllipsis } from "./pagination-ellipsis.js";
import { PaginationItem } from "./pagination-item.js";
import type { PaginationItemsProps, PaginationToken } from "./types.js";

/**
 * PaginationItems maps the calculated page and ellipsis tokens into DOM elements reactively.
 */
export function PaginationItems(props: PaginationItemsProps = {}): SeidrChild {
  const { instance: pg, itemProps = {}, ellipsisProps = {}, ellipsisContent } = props;

  if (!pg) {
    throw new SeidrError("PaginationItems requires an instance coordinator");
  }

  const renderToken = (token: PaginationToken): HTMLLIElement => {
    if (token.type === "page") {
      return PaginationItem({
        instance: pg,
        page: token.page,
        key: token.key,
        ...itemProps,
      });
    }
    return PaginationEllipsis(
      {
        instance: pg,
        key: token.key,
        ...ellipsisProps,
      },
      ellipsisContent,
    );
  };

  if (isValue<PaginationToken[]>(pg.tokens)) {
    return List(
      pg.tokens,
      (token) => token.key,
      (tokenVal) => renderToken(tokenVal()),
      "PaginationItems",
    );
  }

  return pg.tokens.map(renderToken);
}
