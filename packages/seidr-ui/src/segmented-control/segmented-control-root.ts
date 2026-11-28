import {
  $,
  composeRefs,
  getComponentScope,
  isRef,
  onUnmounted,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_SEGMENTED_CONTROL, DATA_PART_ROOT } from "../constants.js";
import type { UseSegmentedControlOptions, UseSegmentedControlResult } from "./types.js";

export interface SegmentedControlRootOptions<T extends keyof SeidrElementTagNameMap = "div">
  extends UseSegmentedControlOptions {
  /**
   * The HTML element tag name to render.
   * @default "div"
   */
  as?: T;

  /**
   * Explicit segmented control instance providing reactive state.
   */
  instance?: UseSegmentedControlResult;

  /**
   * Component identifier override for delegating components.
   */
  dataComponent?: string;

  /**
   * Part identifier override.
   */
  dataPart?: string;
}

export type SegmentedControlRootProps<T extends keyof SeidrElementTagNameMap = "div"> = SegmentedControlRootOptions<T> &
  Omit<SeidrElementProps<T>, keyof SegmentedControlRootOptions<T>>;

/**
 * SegmentedControlRoot is the outer container for a segmented control (role="radiogroup").
 */
export function SegmentedControlRoot<T extends keyof SeidrElementTagNameMap = "div">(
  props: SegmentedControlRootProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance: sc,
    id,
    name: _name,
    value: _value,
    defaultValue: _defaultValue,
    onChange: _onChange,
    orientation: _orientation,
    validationState: _validationState,
    required: _required,
    disabled: _disabled,
    readOnly: _readOnly,
    ref: userRef,
    dataComponent = DATA_COMPONENT_SEGMENTED_CONTROL,
    dataPart = DATA_PART_ROOT,
    ...rest
  } = props;

  if (!sc) {
    throw new SeidrError("SegmentedControlRoot requires an instance coordinator");
  }

  const rootRef = isRef(userRef) ? composeRefs(sc.rootRef, userRef) : sc.rootRef;
  if (isRef(userRef) && getComponentScope()) {
    onUnmounted(() => {
      sc.rootRef(null);
      userRef(null);
    });
  }

  return $(
    as,
    {
      id: id ?? sc.id,
      ...sc.ariaProps,
      ...sc.dataset,
      dataOrientation: sc.orientation,
      dataComponent,
      dataPart,
      ...rest,
      ref: rootRef,
    } as SeidrElementProps<T>,
    children,
  );
}
