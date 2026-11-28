import {
  $,
  type ReactiveValue,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_RADIO_GROUP, DATA_PART_ITEM_LABEL } from "../constants.js";
import type { UseRadioGroupItemResult } from "./types.js";

export interface RadioGroupItemLabelOptions<T extends keyof SeidrElementTagNameMap = "label"> {
  /**
   * The HTML element tag name to render.
   * @default "label"
   */
  as?: T;

  /**
   * Explicit radio group item instance providing reactive state.
   */
  instance?: UseRadioGroupItemResult;

  /**
   * The id of the input that this label is associated with.
   */
  htmlFor?: ReactiveValue<string>;

  /**
   * Component identifier override for delegating components.
   */
  dataComponent?: string;

  /**
   * Part identifier override.
   */
  dataPart?: string;
}

export type RadioGroupItemLabelProps<T extends keyof SeidrElementTagNameMap = "label"> = RadioGroupItemLabelOptions<T> &
  Omit<SeidrElementProps<T>, keyof RadioGroupItemLabelOptions<T>>;

/**
 * The accessible label associated with an individual radio option.
 */
export function RadioGroupItemLabel<T extends keyof SeidrElementTagNameMap = "label">(
  props: RadioGroupItemLabelProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "label" as T,
    instance: item,
    id,
    htmlFor,
    dataComponent = DATA_COMPONENT_RADIO_GROUP,
    dataPart = DATA_PART_ITEM_LABEL,
    ...rest
  } = props;

  if (!item) {
    throw new SeidrError("RadioGroupItemLabel requires an instance coordinator");
  }

  const effectiveHtmlFor = as === "label" ? (htmlFor ?? item.inputId) : undefined;

  return $(
    as,
    {
      id: id ?? item.labelId,
      htmlFor: effectiveHtmlFor,
      ...item.dataset,
      dataComponent,
      dataPart,
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
