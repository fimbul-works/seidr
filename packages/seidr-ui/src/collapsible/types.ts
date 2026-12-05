import type { CleanupFunction, ObservableValue, ReactiveValue } from "@fimbul-works/seidr";
import type { DisclosureDataSet } from "../utils/dataset.js";

export type CollapsibleDataSet = DisclosureDataSet;

export interface UseCollapsibleOptions {
  /** The controlled open state of the collapsible. */
  open?: ReactiveValue<boolean>;

  /** The default open state when initially rendered (uncontrolled). */
  defaultOpen?: boolean;

  /** Event handler called when the open state changes. */
  onOpenChange?: (isOpen: boolean) => void;

  /** Whether the collapsible is disabled. */
  disabled?: ReactiveValue<boolean>;

  /** Unique base identifier for the collapsible. */
  id?: string;
}

export interface UseCollapsibleResult {
  /** The open state (reactive observable or static boolean). */
  isOpen: ReactiveValue<boolean>;

  /** The disabled state (reactive observable or static boolean). */
  isDisabled: ReactiveValue<boolean>;

  /** The base ID of the collapsible. */
  id: string;

  /** The reactive content ID. */
  contentId: ObservableValue<string>;

  /** Registers or overrides the content element ID. */
  registerContentId: (id: string) => CleanupFunction;

  /** Sets the open state manually (guarded by disabled). */
  setIsOpen: (next: boolean | ((prev: boolean) => boolean)) => void;

  /** Opens the collapsible (guarded by disabled). */
  open: () => void;

  /** Closes the collapsible (guarded by disabled). */
  close: () => void;

  /** Toggles the collapsible open/closed (guarded by disabled). */
  toggle: () => void;

  /** Reactive data-* attributes for Root, Trigger, and Content. */
  dataset: CollapsibleDataSet;
}
