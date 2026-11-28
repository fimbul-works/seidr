import type {
  CleanupFunction,
  DerivedValue,
  ObservableValue,
  ReactiveValue,
  SeidrChild,
  SeidrElementProps,
  SeidrElementTagNameMap,
} from "@fimbul-works/seidr";
import type { CollapsibleAnimationOptions, UseCollapsibleResult } from "../collapsible/types.js";
import type { DisclosureDataSet } from "../utils/dataset.js";
import type { AccordionContentProps } from "./accordion-content.js";
import type { AccordionHeaderProps } from "./accordion-header.js";
import type { AccordionItemProps } from "./accordion-item.js";
import type { AccordionRootProps } from "./accordion-root.js";
import type { AccordionTriggerProps } from "./accordion-trigger.js";

export type AccordionDataSet = DisclosureDataSet;

export interface UseAccordionOptions {
  /** The controlled value of the accordion item(s) to expand. */
  value?: ReactiveValue<string[]>;

  /** The value of the accordion item(s) to expand when initially rendered. */
  defaultValue?: string[];

  /** Event handler called when the expanded item(s) change. */
  onChange?: (value: string[]) => void;

  /** Whether multiple items can be opened at the same time. @default false */
  multiple?: boolean;

  /** When `multiple` is false, allows closing content when clicking trigger for an open item. @default false */
  collapsible?: boolean;

  /** Whether keyboard focus should wrap around when reaching the start or end. @default true */
  shouldFocusWrap?: boolean;

  /** Unique base ID for the accordion. */
  id?: string;

  /** Animation configuration using Flaedi, or false to disable JS tweening. */
  animation?: boolean | CollapsibleAnimationOptions;
}

export interface UseAccordionResult {
  /** The base ID of the accordion. */
  id: string;

  /** The array of expanded item values (reactive observable or static array). */
  value: ReactiveValue<string[]>;

  /** Whether multiple items can be opened simultaneously. */
  multiple: boolean;

  /** Whether an active item can be collapsed in single-selection mode. */
  collapsible: boolean;

  /** Whether arrow key navigation wraps around. */
  shouldFocusWrap: boolean;

  /** Sets the active expanded item keys. */
  setValue: (keys: string[]) => void;

  /** Returns whether the item with the given key is currently expanded. */
  isOpen: (key: string) => ReactiveValue<boolean>;

  /** Toggles the expansion state of the item with the given key. */
  toggle: (key: string) => void;

  /** Expands the item with the given key. */
  expand: (key: string) => void;

  /** Collapses the item with the given key. */
  collapse: (key: string) => void;

  /** Registers a trigger button into the accordion's focus order. */
  registerTrigger: (key: string, el: HTMLElement, disabled?: ReactiveValue<boolean>) => CleanupFunction;

  /** Handles arrow and home/end keyboard navigation between accordion triggers. */
  handleKeyDown: (e: KeyboardEvent, key: string) => void;
}

export interface AccordionItemOptions {
  /** A unique value for the item. */
  value: string;

  /** Whether the item is disabled. */
  disabled?: ReactiveValue<boolean>;

  /** Whether to keep the item content mounted in the DOM when collapsed. */
  forceMount?: ReactiveValue<boolean>;

  /** Unique ID for the item. */
  id?: string;
}

export interface AccordionItemInstance {
  /** The item's unique key. */
  value: string;

  /** The expansion state for this item. */
  isOpen: ReactiveValue<boolean>;

  /** The disabled state for this item. */
  isDisabled: ReactiveValue<boolean>;

  /** The reactive trigger ID for this item. */
  triggerId: ObservableValue<string>;

  /** Registers or overrides the trigger element ID. */
  registerTriggerId: (id: string) => CleanupFunction;

  /** The reactive content region ID for this item. */
  contentId: ObservableValue<string>;

  /** Reactive data-* attributes for the item parts. */
  dataset: AccordionDataSet;

  /** The underlying Collapsible coordinator for this item. */
  collapsibleInstance: UseCollapsibleResult;

  /** Toggles this item's expansion state. */
  toggle: () => void;

  /** The parent Accordion coordinator. */
  accordion: UseAccordionResult;
}

export interface AccordionItemBoundHelpers {
  /** Pre-bound AccordionItem container. */
  Root: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<AccordionItemProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Pre-bound AccordionItem container (alias for Root). */
  Item: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<AccordionItemProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Pre-bound AccordionHeader element. */
  Header: <T extends keyof SeidrElementTagNameMap = "h3">(
    props?: Omit<AccordionHeaderProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Pre-bound AccordionTrigger button. */
  Trigger: <T extends keyof SeidrElementTagNameMap = "button">(
    props?: Omit<AccordionTriggerProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Pre-bound AccordionContent disclosure region. */
  Content: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<AccordionContentProps<T>, "instance">,
    children?: SeidrChild,
  ) => DerivedValue<SeidrElementTagNameMap[T] | null>;
}

export interface AccordionItemDescriptor {
  /** Unique key value for the item. */
  value: string;

  /** The header trigger content. */
  trigger: SeidrChild;

  /** The expandable panel content. */
  content: SeidrChild;

  /** Whether the item is disabled. */
  disabled?: ReactiveValue<boolean>;

  /** Whether to keep the item content mounted in the DOM when collapsed. */
  forceMount?: ReactiveValue<boolean>;

  /** Optional custom ID for the item. */
  id?: string;

  /** Tag name for the header element. @default "h3" */
  headerAs?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6";

  /** Element properties for the item container. */
  itemProps?: Omit<AccordionItemProps<"div">, "instance">;

  /** Element properties for the header element. */
  headerProps?: Omit<AccordionHeaderProps<"h1" | "h2" | "h3" | "h4" | "h5" | "h6">, "instance">;

  /** Element properties for the trigger button. */
  triggerProps?: Omit<AccordionTriggerProps<"button">, "instance">;

  /** Element properties for the content region. */
  contentProps?: Omit<AccordionContentProps<"div">, "instance">;

  /** Animation configuration using Flaedi, or false to disable JS tweening. */
  animation?: boolean | CollapsibleAnimationOptions;
}

export interface AccordionInstance extends UseAccordionResult {
  /** Pre-bound AccordionRoot container. */
  Root: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<AccordionRootProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /**
   * Pre-bound compound AccordionItem helper rendering an item from descriptor props
   * (Header, Trigger, and Content). For custom DOM sculpting, use `createItem`.
   */
  Item: <T extends keyof SeidrElementTagNameMap = "div">(
    options: AccordionItemDescriptor & Omit<AccordionItemProps<T>, "instance" | "forceMount" | "id">,
  ) => SeidrElementTagNameMap[T];

  /** Creates an item-level coordinator with pre-bound item helpers for fine-grained DOM sculpting. */
  createItem: (options: AccordionItemOptions) => AccordionItemInstance & AccordionItemBoundHelpers;
}

export type AccordionProps<T extends keyof SeidrElementTagNameMap = "div"> = UseAccordionOptions &
  Omit<SeidrElementProps<T>, "onChange" | "value" | "defaultValue" | "id"> & {
    /** Tag name for root container. @default "div" */
    as?: T;

    /** Optional class name for the root container. */
    className?: ReactiveValue<string>;

    /** Declarative list of items to render, supports static arrays or reactive observable arrays. */
    items?: ReactiveValue<AccordionItemDescriptor[]>;

    /** Props passed directly to Accordion.Root. */
    rootProps?: Omit<AccordionRootProps<T>, "instance">;
  };
