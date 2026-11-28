import {
  $,
  type DerivedValue,
  type ReactiveValue,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  Show,
  wrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_RADIO_GROUP, DATA_PART_ITEM_INDICATOR } from "../constants.js";
import { deriveId, orReactive } from "../utils/reactive.js";
import type { UseRadioGroupItemResult } from "./types.js";

export interface RadioGroupItemIndicatorOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  /**
   * The HTML element tag name to render.
   * @default "div"
   */
  as?: T;

  /**
   * Explicit radio group item instance providing reactive state.
   */
  instance?: UseRadioGroupItemResult;

  /**
   * Used to force mounting when more control is needed (e.g. for CSS animations).
   * When true or reactive truthy, the element is always rendered and styled via data-checked.
   * @default false
   */
  forceMount?: ReactiveValue<boolean>;

  /**
   * Component identifier override for delegating components.
   */
  dataComponent?: string;

  /**
   * Part identifier override.
   */
  dataPart?: string;
}

export type RadioGroupItemIndicatorProps<T extends keyof SeidrElementTagNameMap = "div"> =
  RadioGroupItemIndicatorOptions<T> & Omit<SeidrElementProps<T>, keyof RadioGroupItemIndicatorOptions<T>>;

/**
 * The visual indicator rendered when the radio item is in a checked state.
 */
export function RadioGroupItemIndicator<T extends keyof SeidrElementTagNameMap = "div">(
  props: RadioGroupItemIndicatorProps<T>,
  children?: SeidrChild,
): DerivedValue<SeidrElementTagNameMap[T] | null> {
  const {
    as = "div" as T,
    instance: item,
    forceMount = false,
    id,
    dataComponent = DATA_COMPONENT_RADIO_GROUP,
    dataPart = DATA_PART_ITEM_INDICATOR,
    ...rest
  } = props;

  if (!item) {
    throw new SeidrError("RadioGroupItemIndicator requires an instance coordinator");
  }

  const elementProps = {
    id: id ?? deriveId(item.id, "indicator"),
    ...item.dataset,
    dataComponent,
    dataPart,
    ...rest,
  } as SeidrElementProps<T>;

  const isVisible = wrapValue(orReactive(forceMount, item.isSelected));

  return Show(isVisible, () => $(as, elementProps, children)) as DerivedValue<SeidrElementTagNameMap[T] | null>;
}
