import type {
  CleanupFunction,
  DerivedValue,
  ReactiveARIAMixin,
  ReactiveValue,
  Ref,
  SeidrChild,
  SeidrElementProps,
  SeidrElementTagNameMap,
  Value,
} from "@fimbul-works/seidr";
import type { FormControlDataSet, UseFormControlOptions, UseFormControlResult } from "../form-control/types.js";
import type { DataAttrValue } from "../utils/dataset.js";
import type { RadioGroupDescriptionProps } from "./radio-group-description.js";
import type { RadioGroupErrorMessageProps } from "./radio-group-error-message.js";
import type { RadioGroupItemProps } from "./radio-group-item.js";
import type { RadioGroupItemControlProps } from "./radio-group-item-control.js";
import type { RadioGroupItemDescriptionProps } from "./radio-group-item-description.js";
import type { RadioGroupItemIndicatorProps } from "./radio-group-item-indicator.js";
import type { RadioGroupItemInputProps } from "./radio-group-item-input.js";
import type { RadioGroupItemLabelProps } from "./radio-group-item-label.js";
import type { RadioGroupLabelProps } from "./radio-group-label.js";
import type { RadioGroupRootProps } from "./radio-group-root.js";

export type RadioGroupOrientation = "horizontal" | "vertical";

export interface RadioGroupDataSet extends FormControlDataSet {}

export interface RadioGroupItemDataSet extends RadioGroupDataSet {
  dataChecked?: DataAttrValue;
}

export interface UseRadioGroupOptions extends Omit<UseFormControlOptions, "fieldId"> {
  /**
   * The controlled value of the selected radio button.
   */
  value?: ReactiveValue<string>;

  /**
   * The initial default value when uncontrolled.
   * @default ""
   */
  defaultValue?: string;

  /**
   * Event handler called when the selected radio value changes.
   */
  onChange?: (value: string) => void;

  /**
   * The axis the radio group items should align with.
   * @default "vertical"
   */
  orientation?: ReactiveValue<RadioGroupOrientation>;
}

export interface UseRadioGroupResult {
  /** The unique ID of the radio group. */
  id: ReactiveValue<string>;

  /** The group name attribute shared across all radio inputs. */
  name: ReactiveValue<string | undefined>;

  /** The reactive read-only selected value of the group. */
  value: ReactiveValue<string>;

  /** Reads the current selected value. */
  selectedValue: () => string;

  /** The layout axis orientation. */
  orientation: ReactiveValue<RadioGroupOrientation>;

  /** Sets the selected value if the group is not disabled or readOnly. */
  setSelectedValue: (value: string) => void;

  /** Checks if the given value equals the initial default value. */
  isDefaultValue: (value: string) => boolean;

  /** Checks if the given value is currently selected. */
  isSelectedValue: (value: string) => boolean;

  /** Ref to the radio group root DOM element. */
  rootRef: Ref<HTMLElement>;

  /** Underlying form control state coordinator. */
  formControl: UseFormControlResult;

  /** Visual data-* attributes bound to reactive state. */
  dataset: RadioGroupDataSet;

  /** WAI-ARIA and accessibility props for the root element. */
  ariaProps: ReactiveARIAMixin;
}

export interface UseRadioGroupItemOptions {
  /**
   * The value of the radio button submitted with a form.
   */
  value: string;

  /**
   * Whether this individual radio button is disabled.
   * @default false
   */
  disabled?: ReactiveValue<boolean>;

  /**
   * Optional custom ID for this item container.
   */
  id?: ReactiveValue<string>;
}

export interface UseRadioGroupItemResult {
  /** Unique ID of the radio item container. */
  id: ReactiveValue<string>;

  /** Value represented by this radio item. */
  value: string;

  /** Reactive boolean indicating if this radio item is currently selected. */
  isSelected: ReactiveValue<boolean>;

  /** Reactive boolean indicating if this radio item is disabled (item disabled OR group disabled). */
  isDisabled: ReactiveValue<boolean>;

  /** Reactive boolean indicating if the hidden radio input is currently focused. */
  isFocused: Value<boolean>;

  /** Selects this item if not disabled or readOnly. */
  select: () => void;

  /** Reference to the parent RadioGroup instance. */
  group: UseRadioGroupResult;

  /** Ref to the hidden native radio input element. */
  inputRef: Ref<HTMLInputElement>;

  /** Ref to the visual radio control element. */
  controlRef: Ref<HTMLElement>;

  /** Visual data-* attributes for the item and its subcomponents. */
  dataset: RadioGroupItemDataSet;

  /** Attributes and handlers bound to the native radio input. */
  fieldProps: SeidrElementProps<"input">;

  /** ID for the input element. */
  inputId: ReactiveValue<string>;

  /** ID for the label element. */
  labelId: ReactiveValue<string>;

  /** ID for the description element. */
  descriptionId: ReactiveValue<string>;

  /** Combined aria-describedby referencing group descriptions/errors and item description when mounted. */
  ariaDescribedBy: ReactiveValue<string | undefined>;

  /** Registers an item description ID so it is linked into the radio input's aria-describedby. */
  registerDescription: (id?: ReactiveValue<string>) => CleanupFunction;
}

export interface RadioGroupItemDescriptor {
  /** Optional custom ID for this item container. */
  id?: ReactiveValue<string>;

  /** The value of the radio item. */
  value: string;

  /** The accessible label text or element. */
  label?: SeidrChild;

  /** Optional description text or element. */
  description?: SeidrChild;

  /** Whether this individual item is disabled. */
  disabled?: ReactiveValue<boolean>;

  /** Optional custom indicator element. */
  indicator?: SeidrChild;

  /** Props passed to Item container. */
  itemProps?: Omit<RadioGroupItemProps, "instance">;

  /** Props passed to ItemInput. */
  inputProps?: Omit<RadioGroupItemInputProps, "instance">;

  /** Props passed to ItemControl. */
  controlProps?: Omit<RadioGroupItemControlProps, "instance">;

  /** Props passed to ItemIndicator. */
  indicatorProps?: Omit<RadioGroupItemIndicatorProps, "instance">;

  /** Props passed to the content wrapper enclosing label and description. */
  contentProps?: SeidrElementProps<"div">;

  /** Props passed to ItemLabel. */
  labelProps?: Omit<RadioGroupItemLabelProps, "instance">;

  /** Props passed to ItemDescription. */
  descriptionProps?: Omit<RadioGroupItemDescriptionProps, "instance">;
}

export type RadioGroupItemHelperProps<T extends keyof SeidrElementTagNameMap = "div"> = RadioGroupItemDescriptor &
  Omit<SeidrElementProps<T>, keyof RadioGroupItemDescriptor | "as"> & {
    /** The HTML element tag name to render. @default "div" */
    as?: T;
  };

export interface RadioGroupItemInstance extends UseRadioGroupItemResult {
  Root: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<RadioGroupItemProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Item: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<RadioGroupItemProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Input: (props?: Omit<RadioGroupItemInputProps, "instance">) => HTMLInputElement;
  ItemInput: (props?: Omit<RadioGroupItemInputProps, "instance">) => HTMLInputElement;
  Control: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<RadioGroupItemControlProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  ItemControl: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<RadioGroupItemControlProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Indicator: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<RadioGroupItemIndicatorProps<T>, "instance">,
    children?: SeidrChild,
  ) => DerivedValue<SeidrElementTagNameMap[T] | null>;
  ItemIndicator: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<RadioGroupItemIndicatorProps<T>, "instance">,
    children?: SeidrChild,
  ) => DerivedValue<SeidrElementTagNameMap[T] | null>;
  Label: <T extends keyof SeidrElementTagNameMap = "label">(
    props?: Omit<RadioGroupItemLabelProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  ItemLabel: <T extends keyof SeidrElementTagNameMap = "label">(
    props?: Omit<RadioGroupItemLabelProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Description: <T extends keyof SeidrElementTagNameMap = "span">(
    props?: Omit<RadioGroupItemDescriptionProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  ItemDescription: <T extends keyof SeidrElementTagNameMap = "span">(
    props?: Omit<RadioGroupItemDescriptionProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
}

export interface RadioGroupInstance extends UseRadioGroupResult {
  Root: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<RadioGroupRootProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Label: <T extends keyof SeidrElementTagNameMap = "span">(
    props?: Omit<RadioGroupLabelProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Description: <T extends keyof SeidrElementTagNameMap = "span">(
    props?: Omit<RadioGroupDescriptionProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  ErrorMessage: <T extends keyof SeidrElementTagNameMap = "span">(
    props?: Omit<RadioGroupErrorMessageProps<T>, "instance">,
    children?: SeidrChild,
  ) => DerivedValue<SeidrElementTagNameMap[T] | null>;
  Item: <T extends keyof SeidrElementTagNameMap = "div">(
    optionsOrProps: RadioGroupItemHelperProps<T>,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  createItem: (options: UseRadioGroupItemOptions) => RadioGroupItemInstance;
}
