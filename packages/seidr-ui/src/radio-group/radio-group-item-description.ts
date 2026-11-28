import {
  $,
  getComponentScope,
  onUnmounted,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_RADIO_GROUP, DATA_PART_ITEM_DESCRIPTION } from "../constants.js";
import type { UseRadioGroupItemResult } from "./types.js";

export interface RadioGroupItemDescriptionOptions<T extends keyof SeidrElementTagNameMap = "span"> {
  /**
   * The HTML element tag name to render.
   * @default "span"
   */
  as?: T;

  /**
   * Explicit radio group item instance providing reactive state.
   */
  instance?: UseRadioGroupItemResult;

  /**
   * Component identifier override for delegating components.
   */
  dataComponent?: string;

  /**
   * Part identifier override.
   */
  dataPart?: string;
}

export type RadioGroupItemDescriptionProps<T extends keyof SeidrElementTagNameMap = "span"> =
  RadioGroupItemDescriptionOptions<T> & Omit<SeidrElementProps<T>, keyof RadioGroupItemDescriptionOptions<T>>;

/**
 * Descriptive text associated with an individual radio option.
 */
export function RadioGroupItemDescription<T extends keyof SeidrElementTagNameMap = "span">(
  props: RadioGroupItemDescriptionProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "span" as T,
    instance: item,
    id,
    dataComponent = DATA_COMPONENT_RADIO_GROUP,
    dataPart = DATA_PART_ITEM_DESCRIPTION,
    ...rest
  } = props;

  if (!item) {
    throw new SeidrError("RadioGroupItemDescription requires an instance coordinator");
  }

  const effectiveId = id ?? item.descriptionId;
  const unregister = item.registerDescription(effectiveId);
  if (getComponentScope()) {
    onUnmounted(unregister);
  }

  return $(
    as,
    {
      id: effectiveId,
      ...item.dataset,
      dataComponent,
      dataPart,
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
