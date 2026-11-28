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
import { DATA_COMPONENT_CHECKBOX, DATA_PART_INDICATOR } from "../constants.js";
import { deriveId, orReactive } from "../utils/reactive.js";
import type { UseCheckboxResult } from "./types.js";

export interface CheckboxIndicatorOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  /**
   * The HTML element tag name to render.
   * @default "div"
   */
  as?: T;

  /**
   * Explicit checkbox instance providing reactive state.
   */
  instance?: UseCheckboxResult;

  /**
   * Used to force mounting when more control is needed.
   * Useful when controlling animation.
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

export type CheckboxIndicatorProps<T extends keyof SeidrElementTagNameMap = "div"> = CheckboxIndicatorOptions<T> &
  Omit<SeidrElementProps<T>, "forceMount">;

/**
 * The visual indicator rendered when the checkbox is in a checked or indeterminate state.
 */
export function CheckboxIndicator<T extends keyof SeidrElementTagNameMap = "div">(
  props: CheckboxIndicatorProps<T>,
  children?: SeidrChild,
): DerivedValue<SeidrElementTagNameMap[T] | null> {
  const {
    as = "div" as T,
    instance: cb,
    forceMount,
    id,
    dataComponent = DATA_COMPONENT_CHECKBOX,
    dataPart = DATA_PART_INDICATOR,
    ...rest
  } = props;

  if (!cb) {
    throw new SeidrError("CheckboxIndicator requires an instance coordinator");
  }

  const elementProps = {
    id: id ?? deriveId(cb.id, "indicator"),
    ...cb.dataset,
    dataComponent,
    dataPart,
    ...rest,
  } as SeidrElementProps<T>;

  const isVisible = wrapValue(orReactive(forceMount, cb.checked, cb.indeterminate));

  return Show(isVisible, () => $(as, elementProps, children)) as DerivedValue<SeidrElementTagNameMap[T] | null>;
}
