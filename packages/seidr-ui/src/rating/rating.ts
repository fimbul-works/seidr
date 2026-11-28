import { isUndef } from "@fimbul-works/hvat";
import {
  $,
  createComponent,
  createValue,
  isObservable,
  List,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_PART_GROUP } from "../constants.js";
import { createRating } from "./create-rating.js";
import type { RatingProps, RatingRootProps } from "./types.js";

const makeItemValues = (count: number): number[] =>
  Array.from({ length: Math.max(0, Math.floor(count)) }, (_, i) => i + 1);

/**
 * All-in-One Tier 1 Rating component.
 * Provides an accessible, interactive star/score rating input with hover preview,
 * optional half-star precision, orientation/RTL-aware keyboard navigation, and form reset synchronization.
 */
export const Rating = createComponent(
  <T extends keyof SeidrElementTagNameMap = "div">(
    props: RatingProps<T> = {} as RatingProps<T>,
  ): SeidrElementTagNameMap[T] => {
    const {
      as = "div" as T,
      label,
      description,
      errorMessage,
      fullIcon,
      halfIcon,
      emptyIcon,
      rootProps,
      groupProps,
      itemProps,
      labelProps,
      descriptionProps,
      errorMessageProps,
      hiddenInputProps,
      children,
      max = 5,
      allowHalf = false,
      allowClear = true,
      ...ratingOptions
    } = props;

    const rating = createRating({
      max,
      allowHalf,
      allowClear,
      ...ratingOptions,
    });

    const renderItem = (itemVal: number) =>
      rating.Item(
        { value: itemVal, ...(itemProps ?? {}) },
        rating.ItemIndicator({
          itemValue: itemVal,
          fullIcon,
          halfIcon,
          emptyIcon,
        }),
      );

    const renderedChildren: SeidrChild[] = [];

    if (!isUndef(label)) {
      renderedChildren.push(rating.Label(labelProps, label));
    }

    if (!isUndef(children)) {
      if (Array.isArray(children)) renderedChildren.push(...children);
      else renderedChildren.push(children);
    } else {
      let itemsContent: SeidrChild;
      if (isObservable<number>(max)) {
        const itemValues = createValue<number[]>(makeItemValues(unwrapValue(max)), { hydrate: false });
        max.watch((nextMax) => {
          const count = Math.max(0, Math.floor(nextMax));
          if (count !== itemValues().length) {
            itemValues(makeItemValues(count));
          }
        });
        itemsContent = List(
          itemValues,
          (v) => v,
          (v) => renderItem(v()),
          "RatingItems",
        );
      } else {
        itemsContent = makeItemValues(max).map(renderItem);
      }

      const itemsContainer = $(
        "div",
        {
          ...rating.dataset,
          dataComponent: rating.dataComponent,
          dataPart: DATA_PART_GROUP,
          ...groupProps,
        } as SeidrElementProps<"div">,
        itemsContent,
      );

      renderedChildren.push(itemsContainer);
    }

    if (!isUndef(description)) {
      renderedChildren.push(rating.Description(descriptionProps, description));
    }

    if (!isUndef(errorMessage)) {
      renderedChildren.push(rating.ErrorMessage(errorMessageProps, errorMessage));
    }

    renderedChildren.push(rating.HiddenInput(hiddenInputProps));

    return rating.Root<T>(
      {
        as,
        ...rootProps,
      } as Omit<RatingRootProps<T>, "instance">,
      renderedChildren,
    );
  },
  "Rating",
);
