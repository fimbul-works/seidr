import type {
  ARIARole,
  CleanupFunction,
  DerivedValue,
  Observable,
  ObservableValue,
  ReactiveARIAValue,
  ReactiveValue,
  Ref,
  SeidrChild,
  SeidrElementProps,
  SeidrElementTagNameMap,
} from "@fimbul-works/seidr";
import type { FormControlDescriptionProps } from "../form-control/form-control-description.js";
import type { FormControlErrorMessageProps } from "../form-control/form-control-error-message.js";
import type { FormControlLabelProps } from "../form-control/form-control-label.js";
import type { FormControlDataSet, UseFormControlResult, ValidationState } from "../form-control/types.js";
import type {
  ListboxItemData,
  ListboxItemDescriptionProps,
  ListboxItemIndicatorProps,
  ListboxItemInstance,
  ListboxItemLabelProps,
  ListboxItemProps,
  ListboxNode,
  ListboxSectionData,
  ListboxSectionLabelProps,
  ListboxSectionProps,
  UseListboxItemOptions,
  UseListboxResult,
} from "../listbox/types.js";
import type { PopperArrowProps, UsePopperOptions, UsePopperResult } from "../popper/types.js";
import type { CollectionListRenderOptions, ReactiveNodeList } from "../utils/collection.js";
import type { DisclosureDataSet } from "../utils/dataset.js";
import type { OverlayPortalProps } from "../utils/portal.js";

export type SelectItemData<T = unknown> = ListboxItemData<T>;
export type SelectSectionData<T = unknown> = ListboxSectionData<T>;
export type SelectNode<T = unknown> = ListboxNode<T>;
export type SelectOptionItem<T = unknown> = ListboxItemData<T>;

/** Key constraint that allows `string` when generic `T` is `unknown` and strict `keyof T` otherwise. */
export type SelectOptionKey<T> = unknown extends T ? string : keyof T;

/** Bivariant getter for option/group properties so typed callbacks work in both Tier 1 and Tier 2. */
export type SelectOptionGetter<T, R> = {
  bivarianceHack(item: T): R;
}["bivarianceHack"];

/** Supported input value types for Select selection state. */
export type SelectValueInput<Option = unknown> = string | string[] | Option | Option[] | null | undefined;

/**
 * Callback invoked when Select selection changes.
 * Uses bivariant method syntax so single-select, multi-select, and typed Option handlers are accepted without `any`.
 */
export type SelectChangeHandler<Option = unknown> = {
  bivarianceHack(value: Option | Option[] | string | string[] | null): void;
}["bivarianceHack"];

/** Configuration options for the headless `useSelect` hook. */
export interface UseSelectOptions<Option = unknown, OptGroup = unknown>
  extends Omit<UsePopperOptions, "anchorRef" | "contentRef"> {
  /** Optional custom ID for the select container. */
  id?: string;

  /** The controlled open state of the dropdown. */
  open?: ReactiveValue<boolean>;

  /** Default open state for uncontrolled mode. */
  defaultOpen?: boolean;

  /** Callback fired when open state changes. */
  onOpenChange?: (open: boolean) => void;

  /** Options array or reactive observable. */
  options?:
    | readonly (Option | OptGroup | SelectNode<Option>)[]
    | Observable<readonly (Option | OptGroup | SelectNode<Option>)[]>;

  /** Property name or getter to use as value key. */
  optionValue?: SelectOptionKey<Option> | SelectOptionGetter<Option, string>;

  /** Property name or getter to use as text value for typeahead. */
  optionTextValue?: SelectOptionKey<Option> | SelectOptionGetter<Option, string>;

  /** Property name or getter to use as disabled flag. */
  optionDisabled?: SelectOptionKey<Option> | SelectOptionGetter<Option, boolean>;

  /** Property name or getter that refers to children options of an option group. */
  optionGroupChildren?: SelectOptionKey<OptGroup> | SelectOptionGetter<OptGroup, readonly Option[]>;

  /** Controlled selected value(s). */
  value?: SelectValueInput<Option> | ObservableValue<SelectValueInput<Option>>;

  /** Default selected value(s) for uncontrolled mode. */
  defaultValue?: SelectValueInput<Option>;

  /** Callback fired when the selected value changes. */
  onChange?: SelectChangeHandler<Option>;

  /** Whether the select allows multiple selections. */
  multiple?: boolean;

  /** Whether the select closes automatically when an item is selected. Defaults to `!multiple`. */
  closeOnSelection?: boolean;

  /** Whether empty selection is disallowed. */
  disallowEmptySelection?: boolean;

  /** Whether focus wraps around when navigating items. Defaults to true. */
  shouldFocusWrap?: boolean;

  /** Whether items receive focus on hover. Defaults to true. */
  shouldFocusOnHover?: boolean;

  /** Whether typeahead searching is disabled. */
  disallowTypeAhead?: boolean;

  /** Whether the select is disabled. */
  disabled?: ReactiveValue<boolean>;

  /** Whether the select is read-only. */
  readOnly?: ReactiveValue<boolean>;

  /** Whether the select is required in a form. */
  required?: ReactiveValue<boolean>;

  /** Validation state of the select. */
  validationState?: ReactiveValue<ValidationState | undefined>;

  /** Name of the select for form submission. */
  name?: ReactiveValue<string>;

  /** Content or text to display when no option is selected. */
  placeholder?: SeidrChild;

  /** Whether to keep the content mounted when closed (e.g. for CSS exit transitions). */
  forceMount?: ReactiveValue<boolean>;

  /** Optional target element to portal the dropdown content into (e.g. `getDocument().body`). */
  portalTarget?: HTMLElement;
}

/** Return interface of `useSelect`. */
export interface UseSelectResult<Option = unknown> {
  /** Unique component ID. */
  id: string;

  /** Default child IDs for ARIA linkage. */
  triggerId: string;
  valueId: string;
  listboxId: string;

  /** Registered FormControl label ID (`undefined` when no label is mounted). */
  labelId: ObservableValue<string | undefined>;

  /** Registered FormControl description ID (`undefined` when no description is mounted). */
  descriptionId: ObservableValue<string | undefined>;

  /** Registered FormControl error message ID (`undefined` when no error message is mounted/invalid). */
  errorMessageId: ObservableValue<string | undefined>;

  /** Registered value element ID (`undefined` when no value element is mounted). */
  registeredValueId: ObservableValue<string | undefined>;

  /** Registers or overrides the value element ID for trigger `aria-labelledby`. Returns a cleanup function. */
  registerValueId: (id: ReactiveValue<string> | ObservableValue<string | undefined>) => CleanupFunction;

  /** DOM Element Refs. */
  triggerRef: Ref<HTMLElement>;
  contentRef: Ref<HTMLElement>;
  listboxRef: Ref<HTMLElement>;

  /** Reactive or static open state. */
  isOpen: ReactiveValue<boolean>;

  /** Open the dropdown. */
  open: (focusStrategy?: "first" | "last" | boolean) => void;

  /** Close the dropdown. */
  close: (restoreFocus?: boolean) => void;

  /** Toggle the dropdown open state. */
  toggle: (focusStrategy?: "first" | "last" | boolean) => void;

  /** Whether select is disabled. */
  isDisabled: ObservableValue<boolean>;

  /** Whether select is read-only. */
  isReadOnly: ObservableValue<boolean>;

  /** Whether select is required. */
  isRequired: ObservableValue<boolean>;

  /** Whether select is currently invalid. */
  isInvalid: ObservableValue<boolean>;

  /** Whether select is currently valid. */
  isValid: ObservableValue<boolean>;

  /** Reactive validation state (`"valid" | "invalid" | undefined`). */
  validationState: ObservableValue<ValidationState | undefined>;

  /** Whether multi-selection is enabled. */
  isMultiple: boolean;

  /** Reactive form field name. */
  name: ReactiveValue<string | undefined>;

  /** Placeholder text or child. */
  placeholder?: SeidrChild;

  /** Whether selection is currently empty. */
  isEmpty: DerivedValue<boolean>;

  /** Normalized options list (static array or reactive observable). */
  normalizedOptions: ReactiveValue<SelectNode<Option>[]>;

  /** Guarded updater for setting selected keys programmatically (e.g. autofill sync). */
  setSelectedValues: (values: string[]) => void;

  /** Composed FormControl coordinator. */
  formControl: UseFormControlResult;

  /** Disclosure dataset attributes (`dataExpanded`, `dataClosed`). */
  disclosureDataSet: DisclosureDataSet;

  /** Combined FormControl + Disclosure dataset attributes. */
  dataset: FormControlDataSet & DisclosureDataSet;

  /** Headless Listbox coordinator. */
  listbox: UseListboxResult;

  /** Headless Popper coordinator. */
  popper: UsePopperResult;

  /** Whether content should be kept mounted when closed. */
  forceMount?: ReactiveValue<boolean>;

  /** Optional default target element to portal the dropdown content into. */
  readonly portalTarget?: HTMLElement;

  /** Accessible `aria-labelledby` computation combining mounted label and value IDs. */
  ariaLabelledBy: DerivedValue<string | undefined>;

  /** Accessible `aria-describedby` computation from composed FormControl. */
  ariaDescribedBy: DerivedValue<string | undefined>;

  /** Close on selection flag. */
  closeOnSelection: boolean;

  /** Keydown handler for the trigger element. */
  handleTriggerKeyDown: (e: KeyboardEvent) => void;

  /** Pointer down handler for the trigger element. */
  handleTriggerPointerDown: (e: PointerEvent) => void;

  /** Click handler for the trigger element. */
  handleTriggerClick: (e: MouseEvent) => void;
}

// ---------------------------------------------------------------------------
// Subcomponent Props
// ---------------------------------------------------------------------------

export interface SelectRootOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  as?: T;
  instance?: UseSelectResult;
  dataComponent?: string;
  role?: ReactiveARIAValue<ARIARole>;
}

export type SelectRootProps<T extends keyof SeidrElementTagNameMap = "div"> = SelectRootOptions<T> &
  Omit<SeidrElementProps<T>, keyof SelectRootOptions<T>>;

export interface SelectLabelOptions<T extends keyof SeidrElementTagNameMap = "span"> {
  as?: T;
  instance?: UseSelectResult;
  htmlFor?: ReactiveValue<string>;
  dataComponent?: string;
  dataPart?: string;
}

export type SelectLabelProps<T extends keyof SeidrElementTagNameMap = "span"> = SelectLabelOptions<T> &
  Omit<FormControlLabelProps<T>, "instance" | "as" | "htmlFor" | "dataComponent" | "dataPart">;

export interface SelectTriggerOptions<T extends keyof SeidrElementTagNameMap = "button"> {
  as?: T;
  instance?: UseSelectResult;
  dataComponent?: string;
}

export type SelectTriggerProps<T extends keyof SeidrElementTagNameMap = "button"> = SelectTriggerOptions<T> &
  Omit<SeidrElementProps<T>, keyof SelectTriggerOptions<T>>;

export interface SelectValueOptions<T extends keyof SeidrElementTagNameMap = "span"> {
  as?: T;
  instance?: UseSelectResult;
  dataComponent?: string;
  placeholder?: SeidrChild;
  formatValue?: (selectedNodes: SelectItemData[]) => SeidrChild;
}

export type SelectValueProps<T extends keyof SeidrElementTagNameMap = "span"> = SelectValueOptions<T> &
  Omit<SeidrElementProps<T>, keyof SelectValueOptions<T>>;

export interface SelectIconOptions<T extends keyof SeidrElementTagNameMap = "span"> {
  as?: T;
  instance?: UseSelectResult;
  dataComponent?: string;
}

export type SelectIconProps<T extends keyof SeidrElementTagNameMap = "span"> = SelectIconOptions<T> &
  Omit<SeidrElementProps<T>, keyof SelectIconOptions<T>>;

export interface SelectContentOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  as?: T;
  instance?: UseSelectResult;
  dataComponent?: string;
  /** Keep content mounted in the DOM when closed (e.g. for CSS transitions). */
  forceMount?: ReactiveValue<boolean>;
}

export type SelectPortalProps = OverlayPortalProps;

export type SelectContentProps<T extends keyof SeidrElementTagNameMap = "div"> = SelectContentOptions<T> &
  Omit<SeidrElementProps<T>, keyof SelectContentOptions<T>>;

export interface SelectListboxOptions<T extends keyof SeidrElementTagNameMap = "ul"> {
  as?: T;
  instance?: UseSelectResult;
  dataComponent?: string;
  onfocusin?: (e: FocusEvent) => void;
}

export type SelectListboxProps<T extends keyof SeidrElementTagNameMap = "ul"> = SelectListboxOptions<T> &
  Omit<SeidrElementProps<T>, keyof SelectListboxOptions<T>>;

export type SelectItemProps<T extends keyof SeidrElementTagNameMap = "li"> = ListboxItemProps<T>;
export type SelectItemLabelProps<T extends keyof SeidrElementTagNameMap = "div"> = ListboxItemLabelProps<T>;
export type SelectItemDescriptionProps<T extends keyof SeidrElementTagNameMap = "div"> = ListboxItemDescriptionProps<T>;
export type SelectItemIndicatorProps<T extends keyof SeidrElementTagNameMap = "div"> = ListboxItemIndicatorProps<T>;
export type SelectSectionProps<T extends keyof SeidrElementTagNameMap = "div"> = ListboxSectionProps<T>;
export type SelectSectionLabelProps<T extends keyof SeidrElementTagNameMap = "span"> = ListboxSectionLabelProps<T>;

export interface SelectHiddenSelectOptions {
  instance?: UseSelectResult;
  dataComponent?: string;
}

export type SelectHiddenSelectProps = SelectHiddenSelectOptions &
  Omit<SeidrElementProps<"select">, keyof SelectHiddenSelectOptions>;

export type SelectArrowProps<T extends keyof SeidrElementTagNameMap = "div"> = Omit<PopperArrowProps<T>, "instance">;
export type SelectDescriptionProps<T extends keyof SeidrElementTagNameMap = "div"> = Omit<
  FormControlDescriptionProps<T>,
  "instance"
>;
export type SelectErrorMessageProps<T extends keyof SeidrElementTagNameMap = "div"> = Omit<
  FormControlErrorMessageProps<T>,
  "instance"
>;

export type SelectListRenderOptions<Option = unknown> = CollectionListRenderOptions<
  SelectItemData<Option>,
  SelectSectionData<Option>,
  ListboxItemInstance,
  Omit<SelectItemProps, "instance" | "value">
>;

// ---------------------------------------------------------------------------
// Tier 2 Coordinator Instance Interface
// ---------------------------------------------------------------------------

export interface SelectInstance<Option = unknown> extends UseSelectResult<Option> {
  createItem: (options: UseListboxItemOptions) => ListboxItemInstance;

  Root: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<SelectRootProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  Label: <T extends keyof SeidrElementTagNameMap = "span">(
    props?: Omit<SelectLabelProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  Trigger: <T extends keyof SeidrElementTagNameMap = "button">(
    props?: Omit<SelectTriggerProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  Value: <T extends keyof SeidrElementTagNameMap = "span">(
    props?: Omit<SelectValueProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  Icon: <T extends keyof SeidrElementTagNameMap = "span">(
    props?: Omit<SelectIconProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  Portal: (props?: SelectPortalProps, children?: SeidrChild) => SeidrChild;

  Content: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<SelectContentProps<T>, "instance">,
    children?: SeidrChild,
  ) => DerivedValue<SeidrElementTagNameMap[T] | null>;

  Listbox: <T extends keyof SeidrElementTagNameMap = "ul">(
    props?: Omit<SelectListboxProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  Item: <T extends keyof SeidrElementTagNameMap = "li">(
    props: Omit<SelectItemProps<T>, "instance"> & { value: string },
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  Section: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: SelectSectionProps<T>,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  SectionLabel: <T extends keyof SeidrElementTagNameMap = "span">(
    props?: SelectSectionLabelProps<T>,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  HiddenSelect: (props?: Omit<SelectHiddenSelectProps, "instance">) => SeidrElementTagNameMap["select"];

  Arrow: <T extends keyof SeidrElementTagNameMap = "div">(props?: SelectArrowProps<T>) => SeidrElementTagNameMap[T];

  Description: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: SelectDescriptionProps<T>,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  ErrorMessage: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: SelectErrorMessageProps<T>,
    children?: SeidrChild,
  ) => DerivedValue<SeidrElementTagNameMap[T] | null>;

  List: (items: ReactiveNodeList<SelectNode<Option>>, options?: SelectListRenderOptions<Option>) => SeidrChild;
}

// ---------------------------------------------------------------------------
// Tier 1 All-in-One Component Props
// ---------------------------------------------------------------------------

export interface SelectProps<Option = unknown, OptGroup = unknown> extends UseSelectOptions<Option, OptGroup> {
  label?: SeidrChild;
  description?: SeidrChild;
  errorMessage?: SeidrChild;
  indicator?: SeidrChild;
  /** When `true`, portals floating content via `instance.Portal`. Defaults to `true` if `portalTarget` is provided, otherwise `false`. */
  portal?: boolean;
  /** Extra props forwarded to `instance.Portal` when portaling is active. */
  portalProps?: SelectPortalProps;
  rootProps?: Omit<SelectRootProps<"div">, "instance">;
  labelProps?: Omit<SelectLabelProps<"span">, "instance">;
  triggerProps?: Omit<SelectTriggerProps<"button">, "instance">;
  valueProps?: Omit<SelectValueProps<"span">, "instance">;
  iconProps?: Omit<SelectIconProps<"span">, "instance">;
  contentProps?: Omit<SelectContentProps<"div">, "instance">;
  listboxProps?: Omit<SelectListboxProps<"ul">, "instance">;
  itemProps?: Omit<SelectItemProps, "instance" | "value">;
  descriptionProps?: SelectDescriptionProps<"div">;
  errorMessageProps?: SelectErrorMessageProps<"div">;
  hiddenSelectProps?: Omit<SelectHiddenSelectProps, "instance">;
}
