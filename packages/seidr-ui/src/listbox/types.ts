import type {
  ARIARole,
  DerivedValue,
  Observable,
  ObservableValue,
  ReactiveARIAValue,
  ReactiveValue,
  SeidrChild,
  SeidrElementProps,
  SeidrElementTagNameMap,
} from "@fimbul-works/seidr";
import type { CollectionListRenderOptions, ReactiveNodeList } from "../utils/collection.js";
import type { SelectionDataSet } from "../utils/dataset.js";

/** Selection modes supported by Listbox. */
export type ListboxSelectionMode = "single" | "multiple" | "none";

/** Visual orientation of the listbox. */
export type ListboxOrientation = "vertical" | "horizontal";

/** Supported input value types for Listbox selection state. */
export type ListboxValueInput = string | string[] | Set<string> | null | undefined;

/**
 * Callback invoked when Listbox selection changes.
 * Uses bivariant method syntax so single-select `(v: string | null) => void`,
 * multi-select `(v: string[]) => void`, and union handlers are all accepted without `any`.
 */
export type ListboxChangeHandler = {
  bivarianceHack(value: string | string[] | null): void;
}["bivarianceHack"];

/** High-level data item definition for options rendered in Listbox. */
export interface ListboxItemData<T = unknown> {
  type?: "item";
  value: string;
  label?: SeidrChild;
  textValue?: string;
  disabled?: boolean;
  description?: SeidrChild;
  rawValue?: T;
}

/** High-level section definition for grouped options rendered in Listbox. */
export interface ListboxSectionData<T = unknown> {
  type: "section";
  key: string;
  label: SeidrChild;
  items: ListboxItemData<T>[];
  rawValue?: T;
}

export type ListboxNode<T = unknown> = ListboxItemData<T> | ListboxSectionData<T>;

/** Alias for backward compatibility. */
export type ListboxOptionItem<T = unknown> = ListboxItemData<T>;

/** Configuration options for the headless `useListbox` hook. */
export interface UseListboxOptions {
  /** Optional custom ID for the listbox container. */
  id?: string;

  /**
   * The type of selection allowed.
   * @default "single"
   */
  selectionMode?: ListboxSelectionMode;

  /** Controlled selected value(s). */
  value?: ListboxValueInput | Observable<ListboxValueInput>;

  /** Initial selected value(s) for uncontrolled mode. */
  defaultValue?: ListboxValueInput;

  /** Callback fired when the selection changes. */
  onChange?: ListboxChangeHandler;

  /** Alias callback fired when the selection changes. */
  onValueChange?: ListboxChangeHandler;

  /** Whether empty selection is disallowed. */
  disallowEmptySelection?: boolean;

  /**
   * Whether focus should wrap around when reaching the start/end of the list.
   * @default true
   */
  shouldFocusWrap?: boolean;

  /**
   * Whether options should receive focus/highlight on pointer hover.
   * @default true
   */
  shouldFocusOnHover?: boolean;

  /**
   * When `true`, keyboard and pointer navigation updates `highlightedValue` / `activeDescendantId`
   * without moving DOM focus to option elements (used by Combobox / Search so the `<input>` keeps focus).
   * @default false
   */
  shouldUseVirtualFocus?: boolean;

  /**
   * The axis along which keyboard navigation moves.
   * @default "vertical"
   */
  orientation?: ListboxOrientation;

  /** Whether the entire listbox is disabled. */
  disabled?: ReactiveValue<boolean>;

  /** Whether typeahead searching is disabled. */
  disallowTypeAhead?: boolean;

  /** Whether the listbox or initial option should be automatically focused. */
  autoFocus?: boolean;
}

/** Registration record for an individual listbox option element. */
export interface ListboxItemRegistration {
  value: string;
  el: HTMLElement;
  isItemDisabled: () => boolean;
  textValue: () => string;
}

/** Return interface of `useListbox`. */
export interface UseListboxResult {
  /** Root identifier of the listbox. */
  id: string;

  /** Visual orientation. */
  orientation: ListboxOrientation;

  /** Active selection mode. */
  selectionMode: ListboxSelectionMode;

  /** Whether keyboard navigation wraps at bounds. */
  shouldFocusWrap: boolean;

  /** Whether hover moves focus/highlight. */
  shouldFocusOnHover: boolean;

  /** Whether navigation uses virtual focus (`aria-activedescendant`) instead of DOM `.focus()`. */
  shouldUseVirtualFocus: boolean;

  /** Whether typeahead is disabled. */
  disallowTypeAhead: boolean;

  /** Reactive array of selected string keys. */
  selectedValues: ObservableValue<string[]>;

  /** Reactive key of currently highlighted/focused item. */
  highlightedValue: ObservableValue<string | null>;

  /** Derived DOM element ID of the currently highlighted option (for `aria-activedescendant`). */
  activeDescendantId: DerivedValue<string | undefined>;

  /** Static or reactive boolean indicating whether listbox is disabled. */
  isDisabled: ReactiveValue<boolean>;

  /** Check if a specific item is selected. */
  isSelected: (value: string) => ReactiveValue<boolean>;

  /** Check if a specific item is highlighted. */
  isHighlighted: (value: string) => DerivedValue<boolean>;

  /** Get the roving tab index for an item (returns `undefined` under virtual focus). */
  getItemTabIndex: (value: string, itemDisabled: ReactiveValue<boolean>) => ReactiveValue<number | undefined>;

  /** Toggle or select a specific item value. */
  toggleOrSelect: (value: string) => void;

  /** Update the highlighted item value. */
  highlightValue: (value: string | null) => void;

  /** Register an item element into the listbox coordinator. */
  registerItem: (entry: ListboxItemRegistration) => () => void;

  /** Keydown handler to attach to root or handle bubbling keyboard events. */
  handleRootKeyDown: (e: KeyboardEvent) => void;

  /** Keydown handler to attach directly to an item option. */
  handleItemKeyDown: (e: KeyboardEvent, value: string) => void;

  /** Focus handler for the root element to focus or highlight the active item. */
  handleRootFocus: (e: FocusEvent) => void;
}

/** Options for configuring an individual listbox item state. */
export interface UseListboxItemOptions {
  value: string;
  disabled?: ReactiveValue<boolean>;
  textValue?: ReactiveValue<string | undefined>;
  id?: string;
}

/** Return interface of `useListboxItem`. */
export interface UseListboxItemResult {
  id: string;
  value: string;
  textValue?: ReactiveValue<string | undefined>;
  isSelected: ReactiveValue<boolean>;
  isHighlighted: DerivedValue<boolean>;
  isDisabled: ReactiveValue<boolean>;
  tabIndex: ReactiveValue<number | undefined>;
  dataset: SelectionDataSet;
  labelId: ObservableValue<string | undefined>;
  descriptionId: ObservableValue<string | undefined>;
  registerLabelId: (id: string) => () => void;
  registerDescriptionId: (id: string) => () => void;
  listbox: UseListboxResult;
}

// ---------------------------------------------------------------------------
// Subcomponent Props
// ---------------------------------------------------------------------------

export interface ListboxRootOptions<T extends keyof SeidrElementTagNameMap = "ul"> {
  as?: T;
  instance?: UseListboxResult;
  dataComponent?: string;
  role?: ReactiveARIAValue<ARIARole>;
  onfocusin?: (e: FocusEvent) => void;
}

export type ListboxRootProps<T extends keyof SeidrElementTagNameMap = "ul"> = ListboxRootOptions<T> &
  Omit<SeidrElementProps<T>, keyof ListboxRootOptions<T>>;

export interface ListboxItemOptions<T extends keyof SeidrElementTagNameMap = "li"> {
  as?: T;
  instance?: UseListboxItemResult;
  listbox?: UseListboxResult;
  value: string;
  disabled?: ReactiveValue<boolean>;
  textValue?: ReactiveValue<string | undefined>;
  dataComponent?: string;
  role?: ReactiveARIAValue<ARIARole>;
  label?: SeidrChild;
  description?: SeidrChild;
  indicator?: SeidrChild;
}

export type ListboxItemProps<T extends keyof SeidrElementTagNameMap = "li"> = ListboxItemOptions<T> &
  Omit<SeidrElementProps<T>, keyof ListboxItemOptions<T>>;

export interface ListboxItemLabelOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  as?: T;
  instance?: UseListboxItemResult;
  dataComponent?: string;
}

export type ListboxItemLabelProps<T extends keyof SeidrElementTagNameMap = "div"> = ListboxItemLabelOptions<T> &
  Omit<SeidrElementProps<T>, keyof ListboxItemLabelOptions<T>>;

export interface ListboxItemDescriptionOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  as?: T;
  instance?: UseListboxItemResult;
  dataComponent?: string;
}

export type ListboxItemDescriptionProps<T extends keyof SeidrElementTagNameMap = "div"> =
  ListboxItemDescriptionOptions<T> & Omit<SeidrElementProps<T>, keyof ListboxItemDescriptionOptions<T>>;

export interface ListboxItemIndicatorOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  as?: T;
  instance?: UseListboxItemResult;
  forceMount?: ReactiveValue<boolean>;
  dataComponent?: string;
}

export type ListboxItemIndicatorProps<T extends keyof SeidrElementTagNameMap = "div"> = ListboxItemIndicatorOptions<T> &
  Omit<SeidrElementProps<T>, keyof ListboxItemIndicatorOptions<T>>;

export interface ListboxSectionOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  as?: T;
  dataComponent?: string;
  role?: ReactiveARIAValue<ARIARole>;
}

export type ListboxSectionProps<T extends keyof SeidrElementTagNameMap = "div"> = ListboxSectionOptions<T> &
  Omit<SeidrElementProps<T>, keyof ListboxSectionOptions<T>>;

export interface ListboxSectionLabelOptions<T extends keyof SeidrElementTagNameMap = "span"> {
  as?: T;
  dataComponent?: string;
  role?: ReactiveARIAValue<ARIARole>;
}

export type ListboxSectionLabelProps<T extends keyof SeidrElementTagNameMap = "span"> = ListboxSectionLabelOptions<T> &
  Omit<SeidrElementProps<T>, keyof ListboxSectionLabelOptions<T>>;

// ---------------------------------------------------------------------------
// Coordinator & Tier Types
// ---------------------------------------------------------------------------

export interface ListboxBoundItemHelpers {
  Root: <T extends keyof SeidrElementTagNameMap = "li">(
    props?: Omit<ListboxItemProps<T>, "instance" | "value">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Item: <T extends keyof SeidrElementTagNameMap = "li">(
    props?: Omit<ListboxItemProps<T>, "instance" | "value">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Label: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<ListboxItemLabelProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  ItemLabel: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<ListboxItemLabelProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Description: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<ListboxItemDescriptionProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  ItemDescription: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<ListboxItemDescriptionProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Indicator: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<ListboxItemIndicatorProps<T>, "instance">,
    children?: SeidrChild,
  ) => DerivedValue<SeidrElementTagNameMap[T] | null>;
  ItemIndicator: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<ListboxItemIndicatorProps<T>, "instance">,
    children?: SeidrChild,
  ) => DerivedValue<SeidrElementTagNameMap[T] | null>;
}

export interface ListboxItemInstance extends UseListboxItemResult, ListboxBoundItemHelpers {}

export type ListboxListRenderOptions<T = unknown> = CollectionListRenderOptions<
  ListboxItemData<T>,
  ListboxSectionData<T>,
  ListboxItemInstance,
  Omit<ListboxItemProps, "instance" | "value">
>;

/** Tier 2 Coordinator instance returned by `createListbox`. */
export interface ListboxInstance extends UseListboxResult {
  createItem: (options: UseListboxItemOptions) => ListboxItemInstance;

  Root: <T extends keyof SeidrElementTagNameMap = "ul">(
    props?: Omit<ListboxRootProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  Item: <T extends keyof SeidrElementTagNameMap = "li">(
    props: Omit<ListboxItemProps<T>, "instance"> & { value: string },
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  Section: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: ListboxSectionProps<T>,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  SectionLabel: <T extends keyof SeidrElementTagNameMap = "span">(
    props?: ListboxSectionLabelProps<T>,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  List: (items: ReactiveNodeList<ListboxNode>, options?: ListboxListRenderOptions) => SeidrChild;
}

/** Tier 1 All-in-One Component Props. */
export interface ListboxOptions<T extends keyof SeidrElementTagNameMap = "ul"> extends UseListboxOptions {
  as?: T;
  items?: ReactiveNodeList<ListboxNode>;
  children?: SeidrChild;
  rootProps?: Omit<ListboxRootProps<T>, "instance" | "as">;
  itemProps?: Omit<ListboxItemProps, "instance" | "value">;
  indicator?: SeidrChild;
}

export type ListboxProps<T extends keyof SeidrElementTagNameMap = "ul"> = ListboxOptions<T> &
  Omit<SeidrElementProps<T>, keyof ListboxOptions<T>>;
