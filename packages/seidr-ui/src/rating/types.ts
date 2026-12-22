import type {
  DerivedValue,
  ObservableValue,
  ReactiveValue,
  Ref,
  SeidrChild,
  SeidrElementProps,
  SeidrElementTagNameMap,
} from "@fimbul-works/seidr";
import type { FormControlDescriptionOptions } from "../form-control/form-control-description.js";
import type { FormControlErrorMessageOptions } from "../form-control/form-control-error-message.js";
import type { FormControlLabelOptions } from "../form-control/form-control-label.js";
import type { FormControlDataSet, UseFormControlOptions, UseFormControlResult } from "../form-control/types.js";
import type { Direction } from "../hooks/use-direction.js";

export type RatingOrientation = "horizontal" | "vertical";
export type RatingItemState = "checked" | "unchecked" | "half";

export interface RatingDataSet extends FormControlDataSet {
  dataOrientation: ReactiveValue<RatingOrientation>;
}

export interface UseRatingOptions extends UseFormControlOptions {
  /** Custom data-component attribute prefix. Defaults to "Rating". */
  dataComponent?: string;
  /** Controlled value of the rating. */
  value?: ReactiveValue<number>;
  /** Default value when uncontrolled. Defaults to 0. */
  defaultValue?: number;
  /** Event handler called when the rating value changes. */
  onChange?: (value: number) => void;
  /** Maximum score/stars available. Defaults to 5. */
  max?: ReactiveValue<number>;
  /** Whether half-star precision is allowed (e.g. 2.5, 3.5). Defaults to false. */
  allowHalf?: boolean;
  /** Whether clicking the active rating resets the score to 0. Defaults to true. */
  allowClear?: boolean;
  /** The orientation of the rating control. Defaults to "horizontal". */
  orientation?: ReactiveValue<RatingOrientation>;
  /** Accessible label for the rating group. */
  ariaLabel?: ReactiveValue<string>;
}

export interface UseRatingResult {
  /** Base identifier for the rating component. */
  id: ReactiveValue<string>;
  /** Custom data-component prefix. */
  dataComponent: string;
  /** Optional accessible label forwarded to RatingRoot. */
  ariaLabel?: ReactiveValue<string>;
  /** Static or read-only observable of the committed rating score. */
  value: ReactiveValue<number>;
  /** Read-only observable of the hover preview rating score, or null when not hovering. */
  hoveredValue: ObservableValue<number | null>;
  /** Effective displayed rating score (hoveredValue ?? value). */
  displayValue: DerivedValue<number>;
  /** Maximum rating score. */
  max: ReactiveValue<number>;
  /** Whether half-star precision is active. */
  allowHalf: boolean;
  /** Whether clicking the active value resets to 0. */
  allowClear: boolean;
  /** Orientation of the rating group. */
  orientation: ReactiveValue<RatingOrientation>;
  /** Current static or reactive reading direction from useDirection(). */
  direction: ReactiveValue<Direction>;
  /** Whether the rating control is disabled. */
  isDisabled: ReactiveValue<boolean>;
  /** Whether the rating control is read-only. */
  isReadOnly: ReactiveValue<boolean>;
  /** Embedded form control manager. */
  formControl: UseFormControlResult;
  /** Reactive semantic dataset attributes shared across parts. */
  dataset: RatingDataSet;
  /** Ref to the root container element. */
  rootRef: Ref<HTMLElement>;
  /** Registers or unregisters an item DOM element for keyboard focus movement. */
  registerItem: (itemVal: number, el: HTMLElement | null) => void;
  /** Sets the committed rating value (guarded against disabled/readonly). */
  setValue: (val: number) => void;
  /** Sets the hover preview value (guarded against disabled/readonly). */
  setHoveredValue: (val: number | null) => void;
  /** Commits an item's rating score. */
  commitItemValue: (itemVal: number) => void;
  /** Handles pointer movements across an item to detect full vs half scores. */
  handleItemPointerMove: (e: PointerEvent, itemVal: number, target: HTMLElement) => void;
  /** Handles pointer entering an item. */
  handleItemPointerEnter: (e: PointerEvent, itemVal: number, target: HTMLElement) => void;
  /** Keyboard handler for orientation/RTL-aware arrow keys and Home/End. */
  handleRootKeyDown: (e: KeyboardEvent) => void;
  /** Derives the reactive state ("checked" | "unchecked" | "half") for a specific score item. */
  getItemState: (itemVal: number) => DerivedValue<RatingItemState>;
}

// ---------------------------------------------------------------------------
// Subcomponent Options & Props
// ---------------------------------------------------------------------------

export interface RatingRootOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  as?: T;
  dataComponent?: string;
  dataPart?: string;
  instance?: UseRatingResult;
  children?: SeidrChild;
}
export type RatingRootProps<T extends keyof SeidrElementTagNameMap = "div"> = RatingRootOptions<T> &
  SeidrElementProps<T>;

export interface RatingLabelOptions<T extends keyof SeidrElementTagNameMap = "span">
  extends Omit<FormControlLabelOptions<T>, "instance"> {
  instance?: UseRatingResult;
  children?: SeidrChild;
}
export type RatingLabelProps<T extends keyof SeidrElementTagNameMap = "span"> = RatingLabelOptions<T> &
  SeidrElementProps<T>;

export interface RatingItemOptions<T extends keyof SeidrElementTagNameMap = "span"> {
  as?: T;
  value: number;
  tabIndex?: ReactiveValue<number | undefined>;
  dataComponent?: string;
  dataPart?: string;
  instance?: UseRatingResult;
  children?: SeidrChild;
}
export type RatingItemProps<T extends keyof SeidrElementTagNameMap = "span"> = RatingItemOptions<T> &
  Omit<SeidrElementProps<T>, "value" | "tabIndex">;

export interface RatingItemIndicatorOptions<T extends keyof SeidrElementTagNameMap = "span"> {
  as?: T;
  dataComponent?: string;
  dataPart?: string;
  instance?: UseRatingResult;
  itemValue?: number;
  fullIcon?: SeidrChild;
  halfIcon?: SeidrChild;
  emptyIcon?: SeidrChild;
  children?: SeidrChild;
}
export type RatingItemIndicatorProps<T extends keyof SeidrElementTagNameMap = "span"> = RatingItemIndicatorOptions<T> &
  SeidrElementProps<T>;

export interface RatingDescriptionOptions<T extends keyof SeidrElementTagNameMap = "span">
  extends Omit<FormControlDescriptionOptions<T>, "instance"> {
  instance?: UseRatingResult;
  children?: SeidrChild;
}
export type RatingDescriptionProps<T extends keyof SeidrElementTagNameMap = "span"> = RatingDescriptionOptions<T> &
  SeidrElementProps<T>;

export interface RatingErrorMessageOptions<T extends keyof SeidrElementTagNameMap = "span">
  extends Omit<FormControlErrorMessageOptions<T>, "instance"> {
  instance?: UseRatingResult;
  children?: SeidrChild;
}
export type RatingErrorMessageProps<T extends keyof SeidrElementTagNameMap = "span"> = RatingErrorMessageOptions<T> &
  SeidrElementProps<T>;

export interface RatingHiddenInputOptions {
  instance?: UseRatingResult;
  dataComponent?: string;
  dataPart?: string;
}
export type RatingHiddenInputProps = RatingHiddenInputOptions & Omit<SeidrElementProps<"input">, "type" | "value">;

// ---------------------------------------------------------------------------
// Coordinator Instance (Tier 2) & High-Level Component Props (Tier 1)
// ---------------------------------------------------------------------------

export interface RatingInstance extends UseRatingResult {
  /** Root container element factory (role="radiogroup"). */
  Root: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<RatingRootProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Accessible label element factory. */
  Label: <T extends keyof SeidrElementTagNameMap = "span">(
    props?: Omit<RatingLabelProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Individual rating score item factory (role="radio"). */
  Item: <T extends keyof SeidrElementTagNameMap = "span">(
    props: Omit<RatingItemProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Score item indicator factory rendering full/half/empty states. */
  ItemIndicator: <T extends keyof SeidrElementTagNameMap = "span">(
    props?: Omit<RatingItemIndicatorProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Helper description text element factory. */
  Description: <T extends keyof SeidrElementTagNameMap = "span">(
    props?: Omit<RatingDescriptionProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /** Error message element factory (rendered when invalid). */
  ErrorMessage: <T extends keyof SeidrElementTagNameMap = "span">(
    props?: Omit<RatingErrorMessageProps<T>, "instance">,
    children?: SeidrChild,
  ) => DerivedValue<SeidrElementTagNameMap[T] | null>;

  /** Hidden input for standard native HTML form submissions. */
  HiddenInput: (props?: Omit<RatingHiddenInputProps, "instance">) => SeidrElementTagNameMap["input"];
}

export interface RatingProps<T extends keyof SeidrElementTagNameMap = "div"> extends UseRatingOptions {
  /** Underlying HTML tag for root container. Defaults to "div". */
  as?: T;
  /** High-level label text or element. */
  label?: SeidrChild;
  /** High-level description text or element. */
  description?: SeidrChild;
  /** High-level error message text or element. */
  errorMessage?: SeidrChild;
  /** Custom full star icon. */
  fullIcon?: SeidrChild;
  /** Custom half star icon. */
  halfIcon?: SeidrChild;
  /** Custom empty star icon. */
  emptyIcon?: SeidrChild;
  /** Custom element props for the root element. */
  rootProps?: Omit<RatingRootProps<T>, "instance">;
  /** Custom element props for the items group container. */
  groupProps?: SeidrElementProps<"div">;
  /** Custom element props for each item element. */
  itemProps?: Partial<Omit<RatingItemProps, "instance" | "value">>;
  /** Custom element props for the label element. */
  labelProps?: Omit<RatingLabelProps, "instance">;
  /** Custom element props for the description element. */
  descriptionProps?: Omit<RatingDescriptionProps, "instance">;
  /** Custom element props for the error message element. */
  errorMessageProps?: Omit<RatingErrorMessageProps, "instance">;
  /** Custom element props for the hidden input element. */
  hiddenInputProps?: Omit<RatingHiddenInputProps, "instance">;
  /** Direct children when composing manually. */
  children?: SeidrChild;
}
