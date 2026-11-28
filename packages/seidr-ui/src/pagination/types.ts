import type { ReactiveValue, Ref, SeidrChild, SeidrElementProps, SeidrElementTagNameMap } from "@fimbul-works/seidr";

export type PaginationToken =
  | {
      type: "page";
      page: number;
      isCurrent: boolean;
      key: string;
    }
  | {
      type: "ellipsis";
      key: string;
    };

export interface UsePaginationOptions {
  /**
   * The total number of pages.
   */
  count?: ReactiveValue<number>;

  /**
   * The controlled active page number (1-indexed).
   */
  page?: ReactiveValue<number>;

  /**
   * The default active page number when initially rendered (uncontrolled).
   * @default 1
   */
  defaultPage?: number;

  /**
   * Callback invoked when the active page changes.
   */
  onPageChange?: (page: number) => void;

  /**
   * Number of sibling pages to show before and after the active page.
   * @default 1
   */
  siblingCount?: ReactiveValue<number>;

  /**
   * Whether to always show the first page.
   * @default true
   */
  showFirst?: ReactiveValue<boolean>;

  /**
   * Whether to always show the last page.
   * @default true
   */
  showLast?: ReactiveValue<boolean>;

  /**
   * Whether to always show the same number of items (to avoid layout shift).
   * "no-ellipsis" does not count ellipsis as an item.
   * @default false
   */
  fixedItems?: ReactiveValue<boolean | "no-ellipsis">;

  /**
   * Whether the pagination is disabled.
   * @default false
   */
  disabled?: ReactiveValue<boolean>;
}

export interface UsePaginationResult {
  /** Current active page number (1-indexed). */
  page: ReactiveValue<number>;

  /** Total number of pages. */
  count: ReactiveValue<number>;

  /** Sets the active page number (guarded and clamped between 1 and count). */
  setPage: (page: number) => void;

  /** Navigates to the previous page if available. */
  previous: () => void;

  /** Navigates to the next page if available. */
  next: () => void;

  /** Whether the previous button is disabled (page === 1 or pagination disabled). */
  isPreviousDisabled: ReactiveValue<boolean>;

  /** Whether the next button is disabled (page === count or pagination disabled). */
  isNextDisabled: ReactiveValue<boolean>;

  /** Whether the entire pagination is disabled. */
  isDisabled: ReactiveValue<boolean>;

  /** Reactive list of pagination tokens (pages and ellipses). */
  tokens: ReactiveValue<PaginationToken[]>;

  /** Ref to the root container. */
  rootRef: Ref<HTMLElement>;
}

export interface PaginationRootOptions<T extends keyof SeidrElementTagNameMap = "nav"> {
  /** The HTML element tag name to render. @default "nav" */
  as?: T;

  /** Explicit coordinator instance providing reactive state. */
  instance?: UsePaginationResult;

  /** Accessible label for the navigation landmark. @default "Pagination" */
  ariaLabel?: ReactiveValue<string>;

  dataComponent?: string;
  dataPart?: string;
}

export type PaginationRootProps<T extends keyof SeidrElementTagNameMap = "nav"> = PaginationRootOptions<T> &
  SeidrElementProps<T>;

export interface PaginationListOptions<T extends keyof SeidrElementTagNameMap = "ul"> {
  /** The HTML element tag name to render. @default "ul" */
  as?: T;

  /** Explicit coordinator instance providing reactive state. */
  instance?: UsePaginationResult;

  dataComponent?: string;
  dataPart?: string;
}

export type PaginationListProps<T extends keyof SeidrElementTagNameMap = "ul"> = PaginationListOptions<T> &
  SeidrElementProps<T>;

export interface PaginationItemOptions<T extends keyof SeidrElementTagNameMap = "button"> {
  /** The HTML element tag name to render for the button. @default "button" */
  as?: T;

  /** Explicit coordinator instance providing reactive state. */
  instance?: UsePaginationResult;

  /** The 1-indexed page number represented by this item. */
  page: number;

  key?: string;
  dataComponent?: string;
  dataPart?: string;
  onclick?: (e: MouseEvent) => void;
}

export type PaginationItemProps<T extends keyof SeidrElementTagNameMap = "button"> = PaginationItemOptions<T> &
  SeidrElementProps<T>;

export interface PaginationEllipsisOptions<T extends keyof SeidrElementTagNameMap = "span"> {
  /** The HTML element tag name to render for the ellipsis text/symbol. @default "span" */
  as?: T;

  /** Explicit coordinator instance providing reactive state. */
  instance?: UsePaginationResult;

  key?: string;
  dataComponent?: string;
  dataPart?: string;
}

export type PaginationEllipsisProps<T extends keyof SeidrElementTagNameMap = "span"> = PaginationEllipsisOptions<T> &
  SeidrElementProps<T>;

export interface PaginationPreviousOptions<T extends keyof SeidrElementTagNameMap = "button"> {
  /** The HTML element tag name to render. @default "button" */
  as?: T;

  /** Explicit coordinator instance providing reactive state. */
  instance?: UsePaginationResult;

  dataComponent?: string;
  dataPart?: string;
  onclick?: (e: MouseEvent) => void;
}

export type PaginationPreviousProps<T extends keyof SeidrElementTagNameMap = "button"> = PaginationPreviousOptions<T> &
  SeidrElementProps<T>;

export interface PaginationNextOptions<T extends keyof SeidrElementTagNameMap = "button"> {
  /** The HTML element tag name to render. @default "button" */
  as?: T;

  /** Explicit coordinator instance providing reactive state. */
  instance?: UsePaginationResult;

  dataComponent?: string;
  dataPart?: string;
  onclick?: (e: MouseEvent) => void;
}

export type PaginationNextProps<T extends keyof SeidrElementTagNameMap = "button"> = PaginationNextOptions<T> &
  SeidrElementProps<T>;

export interface PaginationItemsProps {
  /** Explicit coordinator instance providing reactive state. */
  instance?: UsePaginationResult;

  /** Props passed to individual page item buttons. */
  itemProps?: Partial<Omit<PaginationItemProps, "instance" | "page">>;

  /** Props passed to ellipsis elements. */
  ellipsisProps?: Partial<Omit<PaginationEllipsisProps, "instance">>;

  /** Custom ellipsis content. @default "…" */
  ellipsisContent?: SeidrChild;
}

export interface PaginationInstance extends UsePaginationResult {
  /** Root `<nav>` container element. */
  Root: <T extends keyof SeidrElementTagNameMap = "nav">(
    props?: Omit<PaginationRootProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** `<ul>` list container element. */
  List: <T extends keyof SeidrElementTagNameMap = "ul">(
    props?: Omit<PaginationListProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Page item element: `<li><button ...>page</button></li>`. */
  Item: <T extends keyof SeidrElementTagNameMap = "button">(
    props: Omit<PaginationItemProps<T>, "instance">,
    children?: SeidrChild,
  ) => HTMLLIElement;

  /** Ellipsis element: `<li><span ...>…</span></li>`. */
  Ellipsis: <T extends keyof SeidrElementTagNameMap = "span">(
    props?: Omit<PaginationEllipsisProps<T>, "instance">,
    children?: SeidrChild,
  ) => HTMLLIElement;

  /** Previous page button: `<li><button ...>Previous</button></li>`. */
  Previous: <T extends keyof SeidrElementTagNameMap = "button">(
    props?: Omit<PaginationPreviousProps<T>, "instance">,
    children?: SeidrChild,
  ) => HTMLLIElement;

  /** Next page button: `<li><button ...>Next</button></li>`. */
  Next: <T extends keyof SeidrElementTagNameMap = "button">(
    props?: Omit<PaginationNextProps<T>, "instance">,
    children?: SeidrChild,
  ) => HTMLLIElement;

  /** Automatically renders the calculated page items and ellipses. */
  Items: (props?: Omit<PaginationItemsProps, "instance">) => SeidrChild;
}

export interface PaginationProps<T extends keyof SeidrElementTagNameMap = "nav"> extends UsePaginationOptions {
  /** The HTML element tag name for the root container. @default "nav" */
  as?: T;

  /** Accessible label for the navigation landmark. @default "Pagination" */
  ariaLabel?: ReactiveValue<string>;

  /** Whether to render previous and next buttons. @default true */
  showControls?: boolean;

  /** Custom previous button label or element. @default "Previous" */
  previousLabel?: SeidrChild;

  /** Custom next button label or element. @default "Next" */
  nextLabel?: SeidrChild;

  /** Custom ellipsis content. @default "…" */
  ellipsisContent?: SeidrChild;

  /** Props passed to Pagination.Root. */
  rootProps?: Partial<Omit<PaginationRootProps<T>, "instance">>;

  /** Props passed to Pagination.List. */
  listProps?: Partial<Omit<PaginationListProps, "instance">>;

  /** Props passed to page items. */
  itemProps?: Partial<Omit<PaginationItemProps, "instance" | "page">>;

  /** Props passed to ellipsis items. */
  ellipsisProps?: Partial<Omit<PaginationEllipsisProps, "instance">>;

  /** Props passed to previous button. */
  previousProps?: Partial<Omit<PaginationPreviousProps, "instance">>;

  /** Props passed to next button. */
  nextProps?: Partial<Omit<PaginationNextProps, "instance">>;
}
