import type { SeidrChild, SeidrElementTagNameMap } from "@fimbul-works/seidr";
import { PaginationEllipsis } from "./pagination-ellipsis.js";
import { PaginationItem } from "./pagination-item.js";
import { PaginationItems } from "./pagination-items.js";
import { PaginationList } from "./pagination-list.js";
import { PaginationNext } from "./pagination-next.js";
import { PaginationPrevious } from "./pagination-previous.js";
import { PaginationRoot } from "./pagination-root.js";
import type {
  PaginationEllipsisProps,
  PaginationInstance,
  PaginationItemProps,
  PaginationItemsProps,
  PaginationListProps,
  PaginationNextProps,
  PaginationPreviousProps,
  PaginationRootProps,
  UsePaginationOptions,
} from "./types.js";
import { usePagination } from "./use-pagination.js";

/**
 * Creates a Pagination state coordinator instance with pre-bound compound element helpers.
 */
export function createPagination(options: UsePaginationOptions = {}): PaginationInstance {
  const instance = usePagination(options);

  return {
    ...instance,
    Root: <T extends keyof SeidrElementTagNameMap = "nav">(
      props: Omit<PaginationRootProps<T>, "instance"> = {} as Omit<PaginationRootProps<T>, "instance">,
      children?: SeidrChild,
    ) => PaginationRoot({ instance, ...props } as PaginationRootProps<T>, children),
    List: <T extends keyof SeidrElementTagNameMap = "ul">(
      props: Omit<PaginationListProps<T>, "instance"> = {} as Omit<PaginationListProps<T>, "instance">,
      children?: SeidrChild,
    ) => PaginationList({ instance, ...props } as PaginationListProps<T>, children),
    Item: <T extends keyof SeidrElementTagNameMap = "button">(
      props: Omit<PaginationItemProps<T>, "instance">,
      children?: SeidrChild,
    ) => PaginationItem({ instance, ...props } as PaginationItemProps<T>, children),
    Ellipsis: <T extends keyof SeidrElementTagNameMap = "span">(
      props: Omit<PaginationEllipsisProps<T>, "instance"> = {} as Omit<PaginationEllipsisProps<T>, "instance">,
      children?: SeidrChild,
    ) => PaginationEllipsis({ instance, ...props } as PaginationEllipsisProps<T>, children),
    Previous: <T extends keyof SeidrElementTagNameMap = "button">(
      props: Omit<PaginationPreviousProps<T>, "instance"> = {} as Omit<PaginationPreviousProps<T>, "instance">,
      children?: SeidrChild,
    ) => PaginationPrevious({ instance, ...props } as PaginationPreviousProps<T>, children),
    Next: <T extends keyof SeidrElementTagNameMap = "button">(
      props: Omit<PaginationNextProps<T>, "instance"> = {} as Omit<PaginationNextProps<T>, "instance">,
      children?: SeidrChild,
    ) => PaginationNext({ instance, ...props } as PaginationNextProps<T>, children),
    Items: (props: Omit<PaginationItemsProps, "instance"> = {}) => PaginationItems({ instance, ...props }),
  };
}
