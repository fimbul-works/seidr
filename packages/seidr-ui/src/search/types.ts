import type {
  DerivedValue,
  ObservableValue,
  SeidrChild,
  SeidrElementProps,
  SeidrElementTagNameMap,
} from "@fimbul-works/seidr";
import type {
  ComboboxArrowProps,
  ComboboxContentProps,
  ComboboxControlProps,
  ComboboxDescriptionProps,
  ComboboxErrorMessageProps,
  ComboboxHiddenSelectProps,
  ComboboxIconProps,
  ComboboxInputProps,
  ComboboxItemData,
  ComboboxItemDescriptionProps,
  ComboboxItemIndicatorProps,
  ComboboxItemInstance,
  ComboboxItemLabelProps,
  ComboboxItemProps,
  ComboboxLabelProps,
  ComboboxListboxProps,
  ComboboxListRenderOptions,
  ComboboxNode,
  ComboboxPortalProps,
  ComboboxRootProps,
  ComboboxSectionData,
  ComboboxSectionLabelProps,
  ComboboxSectionProps,
  ComboboxTriggerProps,
  UseComboboxOptions,
  UseComboboxResult,
} from "../combobox/types.js";
import type { UseListboxItemOptions } from "../listbox/types.js";
import type { ReactiveNodeList } from "../utils/collection.js";
import type { OverlayPortalHelper } from "../utils/portal.js";

export type SearchItemData<T = unknown> = ComboboxItemData<T>;
export type SearchSectionData<T = unknown> = ComboboxSectionData<T>;
export type SearchNode<T = unknown> = ComboboxNode<T>;

/** Configuration options for the headless `useSearch` hook. */
export interface UseSearchOptions<Option = unknown, OptGroup = unknown>
  extends Omit<UseComboboxOptions<Option, OptGroup>, "defaultFilter" | "onInputChange"> {
  /** Debounce milliseconds before making suggestion requests. Defaults to 0 (no debounce). */
  debounceOptionsMillisecond?: number;

  /** Async or sync event handler called when the search query changes. */
  onInputChange?: (value: string) => Promise<void> | void;
}

/** Return interface of `useSearch`. */
export interface UseSearchResult<Option = unknown> extends UseComboboxResult<Option> {
  /** Reactive state indicating whether async suggestion fetching is currently in progress. */
  isLoadingSuggestions: ObservableValue<boolean>;

  /** Derived boolean indicating whether the search returned zero results. */
  noResult: DerivedValue<boolean>;
}

// ---------------------------------------------------------------------------
// Subcomponent Props
// ---------------------------------------------------------------------------

export interface SearchIndicatorOptions<T extends keyof SeidrElementTagNameMap = "span"> {
  as?: T;
  instance?: UseSearchResult;
  dataComponent?: string;
  loadingComponent?: SeidrChild;
}

export type SearchIndicatorProps<T extends keyof SeidrElementTagNameMap = "span"> = SearchIndicatorOptions<T> &
  Omit<SeidrElementProps<T>, keyof SearchIndicatorOptions<T>>;

export interface SearchNoResultOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  as?: T;
  instance?: UseSearchResult;
  dataComponent?: string;
}

export type SearchNoResultProps<T extends keyof SeidrElementTagNameMap = "div"> = SearchNoResultOptions<T> &
  Omit<SeidrElementProps<T>, keyof SearchNoResultOptions<T>>;

export type SearchRootProps<T extends keyof SeidrElementTagNameMap = "div"> = ComboboxRootProps<T>;
export type SearchLabelProps<T extends keyof SeidrElementTagNameMap = "label"> = ComboboxLabelProps<T>;
export type SearchControlProps<T extends keyof SeidrElementTagNameMap = "div"> = ComboboxControlProps<T>;
export type SearchInputProps<T extends keyof SeidrElementTagNameMap = "input"> = ComboboxInputProps<T>;
export type SearchTriggerProps<T extends keyof SeidrElementTagNameMap = "button"> = ComboboxTriggerProps<T>;
export type SearchIconProps<T extends keyof SeidrElementTagNameMap = "span"> = ComboboxIconProps<T>;
export type SearchPortalProps = ComboboxPortalProps;
export type SearchContentProps<T extends keyof SeidrElementTagNameMap = "div"> = ComboboxContentProps<T>;
export type SearchListboxProps<T extends keyof SeidrElementTagNameMap = "ul"> = ComboboxListboxProps<T>;
export type SearchItemProps<T extends keyof SeidrElementTagNameMap = "li"> = ComboboxItemProps<T>;
export type SearchItemLabelProps<T extends keyof SeidrElementTagNameMap = "div"> = ComboboxItemLabelProps<T>;
export type SearchItemDescriptionProps<T extends keyof SeidrElementTagNameMap = "div"> =
  ComboboxItemDescriptionProps<T>;
export type SearchItemIndicatorProps<T extends keyof SeidrElementTagNameMap = "div"> = ComboboxItemIndicatorProps<T>;
export type SearchSectionProps<T extends keyof SeidrElementTagNameMap = "div"> = ComboboxSectionProps<T>;
export type SearchSectionLabelProps<T extends keyof SeidrElementTagNameMap = "span"> = ComboboxSectionLabelProps<T>;
export type SearchHiddenSelectProps = ComboboxHiddenSelectProps;
export type SearchDescriptionProps<T extends keyof SeidrElementTagNameMap = "div"> = ComboboxDescriptionProps<T>;
export type SearchErrorMessageProps<T extends keyof SeidrElementTagNameMap = "div"> = ComboboxErrorMessageProps<T>;
export type SearchArrowProps<T extends keyof SeidrElementTagNameMap = "div"> = ComboboxArrowProps<T>;

export interface SearchItemInstance extends ComboboxItemInstance {}

export type SearchListRenderOptions<Option = unknown> = ComboboxListRenderOptions<Option>;

/** Compound instance returned by `createSearch`. */
export interface SearchInstance<Option = unknown> extends UseSearchResult<Option> {
  createItem: (options: UseListboxItemOptions) => SearchItemInstance;

  Root: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<SearchRootProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  Label: <T extends keyof SeidrElementTagNameMap = "label">(
    props?: Omit<SearchLabelProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  Control: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<SearchControlProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  Input: <T extends keyof SeidrElementTagNameMap = "input">(
    props?: Omit<SearchInputProps<T>, "instance">,
  ) => SeidrElementTagNameMap[T];

  Trigger: <T extends keyof SeidrElementTagNameMap = "button">(
    props?: Omit<SearchTriggerProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  Icon: <T extends keyof SeidrElementTagNameMap = "span">(
    props?: Omit<SearchIconProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  Indicator: <T extends keyof SeidrElementTagNameMap = "span">(
    props?: Omit<SearchIndicatorProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  NoResult: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<SearchNoResultProps<T>, "instance">,
    children?: SeidrChild,
  ) => DerivedValue<SeidrElementTagNameMap[T] | null>;

  Portal: OverlayPortalHelper;

  Content: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<SearchContentProps<T>, "instance">,
    children?: SeidrChild,
  ) => DerivedValue<SeidrElementTagNameMap[T] | null>;

  Listbox: <T extends keyof SeidrElementTagNameMap = "ul">(
    props?: Omit<SearchListboxProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  Item: <T extends keyof SeidrElementTagNameMap = "li">(
    props: Omit<SearchItemProps<T>, "instance"> & { value: string },
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  Section: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: SearchSectionProps<T>,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  SectionLabel: <T extends keyof SeidrElementTagNameMap = "span">(
    props?: SearchSectionLabelProps<T>,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  HiddenSelect: (props?: Omit<SearchHiddenSelectProps, "instance">) => SeidrElementTagNameMap["select"];

  Arrow: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<SearchArrowProps<T>, "instance">,
  ) => SeidrElementTagNameMap[T];

  Description: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<SearchDescriptionProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  ErrorMessage: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<SearchErrorMessageProps<T>, "instance">,
    children?: SeidrChild,
  ) => DerivedValue<SeidrElementTagNameMap[T] | null>;

  List: (items: ReactiveNodeList<SearchNode<Option>>, options?: SearchListRenderOptions<Option>) => SeidrChild;
}

// ---------------------------------------------------------------------------
// Tier 1 All-in-One Component Props
// ---------------------------------------------------------------------------

export interface SearchProps<Option = unknown, OptGroup = unknown> extends UseSearchOptions<Option, OptGroup> {
  label?: SeidrChild;
  description?: SeidrChild;
  errorMessage?: SeidrChild;
  /** Visual icon/content rendered inside `Search.Indicator` when not loading (defaults to `Search.Icon`). */
  indicator?: SeidrChild;
  /** Visual indicator rendered inside `Search.Indicator` while async suggestions are loading. */
  loadingIndicator?: SeidrChild;
  /** Selection indicator rendered inside each selected option's `ItemIndicator`. */
  itemIndicator?: SeidrChild;
  noResult?: SeidrChild;
  labelProps?: Omit<SearchLabelProps<"label">, "instance">;
  descriptionProps?: Omit<SearchDescriptionProps<"div">, "instance">;
  errorMessageProps?: Omit<SearchErrorMessageProps<"div">, "instance">;
  inputProps?: Omit<SearchInputProps<"input">, "instance">;
  triggerProps?: Omit<SearchTriggerProps<"button">, "instance">;
  iconProps?: Omit<SearchIconProps<"span">, "instance">;
  indicatorProps?: Omit<SearchIndicatorProps<"span">, "instance">;
  noResultProps?: Omit<SearchNoResultProps<"div">, "instance">;
  controlProps?: Omit<SearchControlProps<"div">, "instance">;
  portalProps?: Omit<SearchPortalProps, "children">;
  contentProps?: Omit<SearchContentProps<"div">, "instance">;
  listboxProps?: Omit<SearchListboxProps<"ul">, "instance">;
  rootProps?: Omit<SearchRootProps<"div">, "instance">;
  hiddenSelectProps?: Omit<SearchHiddenSelectProps, "instance">;
  itemProps?: Omit<SearchItemProps<"li">, "instance" | "value">;
}
