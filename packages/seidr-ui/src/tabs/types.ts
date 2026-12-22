import type {
  CleanupFunction,
  ObservableValue,
  ReactiveValue,
  SeidrChild,
  SeidrElementProps,
  SeidrElementTagNameMap,
  Value,
} from "@fimbul-works/seidr";
import type { DataAttrValue } from "../utils/dataset.js";

export type TabsOrientation = "horizontal" | "vertical";
export type TabsActivationMode = "automatic" | "manual";

export interface TabsDataSet {
  dataOrientation: ReactiveValue<TabsOrientation>;
  dataDisabled?: DataAttrValue;
}

export interface UseTabsOptions {
  /** The unique ID for the tabs collection. */
  id?: string;

  /** Controlled value of the currently active tab. */
  value?: ReactiveValue<string>;

  /** Default value of the active tab when uncontrolled. */
  defaultValue?: string;

  /** Event callback fired when the active tab changes. */
  onChange?: (value: string) => void;

  /**
   * The orientation of the tabs.
   * @default "horizontal"
   */
  orientation?: ReactiveValue<TabsOrientation>;

  /**
   * Whether tabs are activated automatically on arrow focus or manually via Enter/Space.
   * @default "automatic"
   */
  activationMode?: TabsActivationMode;

  /** Whether the entire tab collection is disabled. */
  disabled?: ReactiveValue<boolean>;

  /**
   * Whether keyboard arrow navigation wraps around from last to first.
   * @default true
   */
  shouldFocusWrap?: boolean;
}

export interface UseTabsResult {
  /** Root unique ID. */
  id: string;

  /** Current active tab value (reactive or static). */
  value: ReactiveValue<string>;

  /** Reads the active tab value synchronously. */
  selectedValue: () => string;

  /** Updates the active tab value (guarded against disabled states). */
  setSelectedValue: (value: string) => void;

  /** The orientation of the tabs. */
  orientation: ReactiveValue<TabsOrientation>;

  /** The activation mode of the tabs. */
  activationMode: TabsActivationMode;

  /** Whether the tabs are disabled. */
  isDisabled: ReactiveValue<boolean>;

  /** Whether keyboard arrow navigation wraps. */
  shouldFocusWrap: boolean;

  /** Checks if a specific tab is active. */
  isSelected: (key: string) => ReactiveValue<boolean>;

  /** Focused tab key for roving tabindex tracking. */
  focusedKey: Value<string>;

  /** Generates a deterministic trigger ID. */
  generateTriggerId: (key: string) => string;

  /** Generates a deterministic content panel ID. */
  generateContentId: (key: string) => string;

  /** Returns the reactive trigger ID for a tab key (reflecting custom overrides). */
  getTriggerId: (key: string) => ObservableValue<string>;

  /** Returns the reactive content panel ID for a tab key (reflecting custom overrides). */
  getContentId: (key: string) => ObservableValue<string>;

  /** Registers a custom content panel ID for cross-part ARIA linking. */
  registerContentId: (key: string, customId?: ReactiveValue<string>) => CleanupFunction;

  /** Registers a trigger element for keyboard navigation and roving tabindex. */
  registerTrigger: (
    key: string,
    el: HTMLElement,
    disabledProp?: ReactiveValue<boolean>,
    customId?: ReactiveValue<string>,
  ) => CleanupFunction;

  /** Currently selected tab DOM element (used by indicator). */
  selectedTabElement: Value<HTMLElement | null>;

  /** Handles key navigation across registered triggers. */
  handleKeyDown: (e: KeyboardEvent, currentKey: string) => void;

  /** Data attribute set for root and subcomponents. */
  dataset: TabsDataSet;
}

export type TabsRootProps<T extends keyof SeidrElementTagNameMap = "div"> = SeidrElementProps<T> & {
  as?: T;
  instance?: UseTabsResult;
  dataComponent?: string;
  dataPart?: string;
};

export type TabsListProps<T extends keyof SeidrElementTagNameMap = "div"> = SeidrElementProps<T> & {
  as?: T;
  instance?: UseTabsResult;
  dataComponent?: string;
  dataPart?: string;
};

export type TabsTriggerProps<T extends keyof SeidrElementTagNameMap = "button"> = Omit<
  SeidrElementProps<T>,
  "disabled" | "type" | "value" | "tabIndex"
> & {
  as?: T;
  value: string;
  disabled?: ReactiveValue<boolean>;
  instance?: UseTabsResult;
  tabIndex?: ReactiveValue<number>;
  /**
   * The type attribute when rendered as a button or input.
   * @default "button"
   */
  type?: ReactiveValue<string>;
  dataComponent?: string;
  dataPart?: string;
};

export type TabsContentProps<T extends keyof SeidrElementTagNameMap = "div"> = Omit<
  SeidrElementProps<T>,
  "keepMounted" | "tabIndex"
> & {
  as?: T;
  value: string;
  /** Keep inactive tab panels mounted in the DOM with `hidden` to preserve form, scroll, or media state across tab switches. */
  keepMounted?: ReactiveValue<boolean>;
  tabIndex?: ReactiveValue<number>;
  instance?: UseTabsResult;
  dataComponent?: string;
  dataPart?: string;
};

export type TabsIndicatorProps<T extends keyof SeidrElementTagNameMap = "div"> = SeidrElementProps<T> & {
  as?: T;
  instance?: UseTabsResult;
  dataComponent?: string;
  dataPart?: string;
};

export interface TabsInstance extends UseTabsResult {
  /** Pre-bound Tabs.Root container element. */
  Root: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<TabsRootProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Pre-bound Tabs.List container element (role="tablist"). */
  List: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<TabsListProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Pre-bound Tabs.Trigger button element (role="tab"). */
  Trigger: <T extends keyof SeidrElementTagNameMap = "button">(
    props: Omit<TabsTriggerProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Pre-bound Tabs.Content panel element (role="tabpanel"). */
  Content: <T extends keyof SeidrElementTagNameMap = "div">(
    props: Omit<TabsContentProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T] | null | ObservableValue<SeidrElementTagNameMap[T] | null>;

  /** Pre-bound Tabs.Indicator visual active indicator (role="presentation"). */
  Indicator: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<TabsIndicatorProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
}

export interface TabsItemDescriptor {
  /** The unique key associating the tab with its content panel. */
  value: string;

  /** Content rendered inside the trigger button. */
  trigger: ReactiveValue<SeidrChild>;

  /** Content rendered inside the tab panel. */
  content: ReactiveValue<SeidrChild>;

  /** Whether this specific tab is disabled. */
  disabled?: ReactiveValue<boolean>;

  /** Props passed to Tabs.Trigger. */
  triggerProps?: Partial<Omit<TabsTriggerProps, "instance" | "value">>;

  /** Props passed to Tabs.Content. */
  contentProps?: Partial<Omit<TabsContentProps, "instance" | "value">>;
}

export interface TabsProps<TRoot extends keyof SeidrElementTagNameMap = "div"> extends UseTabsOptions {
  /** HTML element tag name for the root container. */
  as?: TRoot;

  /** Declarative tab item definitions. */
  items?: ReactiveValue<TabsItemDescriptor[]>;

  /** Props passed to the Root element. */
  rootProps?: Partial<Omit<TabsRootProps<TRoot>, "instance">>;

  /** Props passed to the List element. */
  listProps?: Partial<Omit<TabsListProps, "instance">>;

  /** Whether to render an active Tabs.Indicator pill. */
  indicator?: boolean | Partial<Omit<TabsIndicatorProps, "instance">>;

  /** Children passed to the Root element (for compound composition). */
  children?: SeidrChild;
}
