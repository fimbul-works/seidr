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
import type { UseRadioGroupItemResult } from "../radio-group/types.js";
import type { DataAttrValue } from "../utils/dataset.js";
import type { SegmentedControlDescriptionProps } from "./segmented-control-description.js";
import type { SegmentedControlErrorMessageProps } from "./segmented-control-error-message.js";
import type { SegmentedControlIndicatorProps } from "./segmented-control-indicator.js";
import type { SegmentedControlItemProps } from "./segmented-control-item.js";
import type { SegmentedControlItemControlProps } from "./segmented-control-item-control.js";
import type { SegmentedControlItemDescriptionProps } from "./segmented-control-item-description.js";
import type { SegmentedControlItemIndicatorProps } from "./segmented-control-item-indicator.js";
import type { SegmentedControlItemInputProps } from "./segmented-control-item-input.js";
import type { SegmentedControlItemLabelProps } from "./segmented-control-item-label.js";
import type { SegmentedControlLabelProps } from "./segmented-control-label.js";
import type { SegmentedControlRootProps } from "./segmented-control-root.js";

export type SegmentedControlOrientation = "horizontal" | "vertical";

export interface SegmentedControlDataSet extends FormControlDataSet {}

export interface SegmentedControlItemDataSet extends SegmentedControlDataSet {
  dataChecked?: DataAttrValue;
}

export interface UseSegmentedControlOptions extends Omit<UseFormControlOptions, "fieldId"> {
  /**
   * The controlled value of the selected segmented control item.
   */
  value?: ReactiveValue<string>;

  /**
   * The initial default value when uncontrolled.
   * @default ""
   */
  defaultValue?: string;

  /**
   * Event handler called when the selected value changes.
   */
  onChange?: (value: string) => void;

  /**
   * The axis the segmented control items should align with.
   * @default "horizontal"
   */
  orientation?: ReactiveValue<SegmentedControlOrientation>;
}

export interface UseSegmentedControlResult {
  /** The unique ID of the segmented control. */
  id: ReactiveValue<string>;

  /** The group name attribute shared across all radio inputs. */
  name: ReactiveValue<string | undefined>;

  /** The reactive read-only selected value of the group. */
  value: ReactiveValue<string>;

  /** Reads the current selected value. */
  selectedValue: () => string;

  /** The layout axis orientation. */
  orientation: ReactiveValue<SegmentedControlOrientation>;

  /** Sets the selected value if the control is not disabled or readOnly. */
  setSelectedValue: (value: string) => void;

  /** Checks if the given value equals the initial default value. */
  isDefaultValue: (value: string) => boolean;

  /** Checks if the given value is currently selected. */
  isSelectedValue: (value: string) => boolean;

  /** Ref to the segmented control root DOM element. */
  rootRef: Ref<HTMLElement>;

  /** Underlying form control state coordinator. */
  formControl: UseFormControlResult;

  /** Visual data-* attributes bound to reactive state. */
  dataset: SegmentedControlDataSet;

  /** WAI-ARIA and accessibility props for the root element. */
  ariaProps: ReactiveARIAMixin;

  /** The currently selected item DOM element, used by the sliding indicator. */
  selectedItemElement: Value<HTMLElement | null>;

  /**
   * Registers a segment item element to track position for the sliding indicator
   * and fallback selection on dynamic removal.
   * Returns an unregister cleanup function.
   */
  registerItem: (value: string, el: HTMLElement, isDisabled?: () => boolean) => CleanupFunction;
}

export interface UseSegmentedControlItemOptions {
  /**
   * The value of the segment item submitted with a form.
   */
  value: string;

  /**
   * Whether this individual segment is disabled.
   * @default false
   */
  disabled?: ReactiveValue<boolean>;

  /**
   * Optional custom ID for this item container.
   */
  id?: ReactiveValue<string>;
}

export interface UseSegmentedControlItemResult extends UseRadioGroupItemResult {
  /** Reference to the parent SegmentedControl instance. */
  segmentedControl: UseSegmentedControlResult;
}

export interface SegmentedControlItemDescriptor {
  /** Optional custom ID for this item container. */
  id?: ReactiveValue<string>;

  /** The value of the segment item. */
  value: string;

  /** The accessible label text or element. */
  label?: SeidrChild;

  /** Optional description text or element. */
  description?: SeidrChild;

  /** Whether this individual item is disabled. */
  disabled?: ReactiveValue<boolean>;

  /** Optional custom indicator element. */
  indicator?: SeidrChild;

  /** Whether to render the visual control pill. Defaults to true. */
  control?: boolean;

  /** Props passed to Item container. */
  itemProps?: Omit<SegmentedControlItemProps, "instance">;

  /** Props passed to ItemInput. */
  inputProps?: Omit<SegmentedControlItemInputProps, "instance">;

  /** Props passed to ItemControl. */
  controlProps?: Omit<SegmentedControlItemControlProps, "instance">;

  /** Props passed to ItemIndicator. */
  indicatorProps?: Omit<SegmentedControlItemIndicatorProps, "instance">;

  /** Props passed to the content wrapper enclosing label and description. */
  contentProps?: SeidrElementProps<"div">;

  /** Props passed to ItemLabel. */
  labelProps?: Omit<SegmentedControlItemLabelProps, "instance">;

  /** Props passed to ItemDescription. */
  descriptionProps?: Omit<SegmentedControlItemDescriptionProps, "instance">;
}

export type SegmentedControlItemHelperProps<T extends keyof SeidrElementTagNameMap = "div"> =
  SegmentedControlItemDescriptor &
    Omit<SeidrElementProps<T>, keyof SegmentedControlItemDescriptor | "as"> & {
      /** The HTML element tag name to render. @default "div" */
      as?: T;
    };

export interface SegmentedControlItemInstance extends UseSegmentedControlItemResult {
  Root: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<SegmentedControlItemProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Item: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<SegmentedControlItemProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Input: (props?: Omit<SegmentedControlItemInputProps, "instance">) => HTMLInputElement;
  ItemInput: (props?: Omit<SegmentedControlItemInputProps, "instance">) => HTMLInputElement;
  Control: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<SegmentedControlItemControlProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  ItemControl: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<SegmentedControlItemControlProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Indicator: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<SegmentedControlItemIndicatorProps<T>, "instance">,
    children?: SeidrChild,
  ) => DerivedValue<SeidrElementTagNameMap[T] | null>;
  ItemIndicator: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<SegmentedControlItemIndicatorProps<T>, "instance">,
    children?: SeidrChild,
  ) => DerivedValue<SeidrElementTagNameMap[T] | null>;
  Label: <T extends keyof SeidrElementTagNameMap = "label">(
    props?: Omit<SegmentedControlItemLabelProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  ItemLabel: <T extends keyof SeidrElementTagNameMap = "label">(
    props?: Omit<SegmentedControlItemLabelProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Description: <T extends keyof SeidrElementTagNameMap = "span">(
    props?: Omit<SegmentedControlItemDescriptionProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  ItemDescription: <T extends keyof SeidrElementTagNameMap = "span">(
    props?: Omit<SegmentedControlItemDescriptionProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
}

export interface SegmentedControlListRenderOptions {
  renderItem?: (
    itemVal: Value<SegmentedControlItemDescriptor>,
    key: string,
    instance: SegmentedControlItemInstance,
  ) => SeidrChild;
  itemProps?: Partial<SegmentedControlItemDescriptor>;
}

export interface SegmentedControlInstance extends UseSegmentedControlResult {
  createItem: (options: UseSegmentedControlItemOptions) => SegmentedControlItemInstance;
  Root: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<SegmentedControlRootProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Indicator: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<SegmentedControlIndicatorProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Label: <T extends keyof SeidrElementTagNameMap = "span">(
    props?: Omit<SegmentedControlLabelProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  Description: <T extends keyof SeidrElementTagNameMap = "span">(
    props?: Omit<SegmentedControlDescriptionProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  ErrorMessage: <T extends keyof SeidrElementTagNameMap = "span">(
    props?: Omit<SegmentedControlErrorMessageProps<T>, "instance">,
    children?: SeidrChild,
  ) => DerivedValue<SeidrElementTagNameMap[T] | null>;
  Item: <T extends keyof SeidrElementTagNameMap = "div">(
    optionsOrProps: SegmentedControlItemHelperProps<T>,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];
  List: (
    items: ReactiveValue<SegmentedControlItemDescriptor[]>,
    options?: SegmentedControlListRenderOptions,
  ) => SeidrChild;
}
