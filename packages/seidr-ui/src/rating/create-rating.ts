import {
  $,
  type DerivedValue,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
} from "@fimbul-works/seidr";
import { DATA_PART_HIDDEN_INPUT } from "../constants.js";
import { mapReactive } from "../utils/reactive.js";
import { RatingDescription } from "./rating-description.js";
import { RatingErrorMessage } from "./rating-error-message.js";
import { RatingItem } from "./rating-item.js";
import { RatingItemIndicator } from "./rating-item-indicator.js";
import { RatingLabel } from "./rating-label.js";
import { RatingRoot } from "./rating-root.js";
import type {
  RatingDescriptionProps,
  RatingErrorMessageProps,
  RatingHiddenInputProps,
  RatingInstance,
  RatingItemIndicatorProps,
  RatingItemProps,
  RatingLabelProps,
  RatingRootProps,
  UseRatingOptions,
} from "./types.js";
import { useRating } from "./use-rating.js";

/**
 * Creates a headless coordinator for a Rating system (Tier 2).
 * Returns pre-bound element helpers and fine-grained reactive state.
 */
export function createRating(options: UseRatingOptions = {}): RatingInstance {
  const rating = useRating(options);

  const Root = <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<RatingRootProps<T>, "instance">,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] => RatingRoot<T>({ ...props, instance: rating } as RatingRootProps<T>, children);

  const Label = <T extends keyof SeidrElementTagNameMap = "span">(
    props?: Omit<RatingLabelProps<T>, "instance">,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] => RatingLabel<T>({ ...props, instance: rating } as RatingLabelProps<T>, children);

  const Item = <T extends keyof SeidrElementTagNameMap = "span">(
    props: Omit<RatingItemProps<T>, "instance">,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] => RatingItem<T>({ ...props, instance: rating } as RatingItemProps<T>, children);

  const ItemIndicator = <T extends keyof SeidrElementTagNameMap = "span">(
    props?: Omit<RatingItemIndicatorProps<T>, "instance">,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] =>
    RatingItemIndicator<T>({ ...props, instance: rating } as RatingItemIndicatorProps<T>, children);

  const Description = <T extends keyof SeidrElementTagNameMap = "span">(
    props?: Omit<RatingDescriptionProps<T>, "instance">,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] =>
    RatingDescription<T>({ ...props, instance: rating } as RatingDescriptionProps<T>, children);

  const ErrorMessage = <T extends keyof SeidrElementTagNameMap = "span">(
    props?: Omit<RatingErrorMessageProps<T>, "instance">,
    children?: SeidrChild,
  ): DerivedValue<SeidrElementTagNameMap[T] | null> =>
    RatingErrorMessage<T>({ ...props, instance: rating } as RatingErrorMessageProps<T>, children);

  const HiddenInput = (props?: Omit<RatingHiddenInputProps, "instance">): SeidrElementTagNameMap["input"] => {
    const {
      instance: _ignored,
      dataComponent,
      dataPart = DATA_PART_HIDDEN_INPUT,
      ...rest
    } = (props ?? {}) as RatingHiddenInputProps;

    return $("input", {
      type: "hidden",
      name: rating.formControl.name,
      value: mapReactive(rating.value, String),
      disabled: rating.isDisabled,
      readOnly: rating.isReadOnly,
      required: rating.formControl.isRequired,
      ariaHidden: "true",
      tabIndex: -1,
      dataComponent: dataComponent ?? rating.dataComponent,
      dataPart,
      ...rest,
    } as SeidrElementProps<"input">);
  };

  return {
    ...rating,
    Root,
    Label,
    Item,
    ItemIndicator,
    Description,
    ErrorMessage,
    HiddenInput,
  };
}
