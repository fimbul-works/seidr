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
import { DATA_COMPONENT_RADIO_GROUP, DATA_PART_ROOT } from "../constants.js";
import type { UseRadioGroupOptions, UseRadioGroupResult } from "./types.js";

export interface RadioGroupRootOptions<T extends keyof SeidrElementTagNameMap = "div"> extends UseRadioGroupOptions {
  /**
   * The HTML element tag name to render.
   * @default "div"
   */
  as?: T;

  /**
   * Explicit radio group instance providing reactive state.
   */
  instance?: UseRadioGroupResult;

  /**
   * Component identifier override for delegating components.
   */
  dataComponent?: string;

  /**
   * Part identifier override.
   */
  dataPart?: string;
}

export type RadioGroupRootProps<T extends keyof SeidrElementTagNameMap = "div"> = RadioGroupRootOptions<T> &
  Omit<SeidrElementProps<T>, keyof RadioGroupRootOptions<T>>;

/**
 * RadioGroupRoot is the outer container for a radio group (role="radiogroup").
 */
export function RadioGroupRoot<T extends keyof SeidrElementTagNameMap = "div">(
  props: RadioGroupRootProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance: rg,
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
    dataComponent = DATA_COMPONENT_RADIO_GROUP,
    dataPart = DATA_PART_ROOT,
    ...rest
  } = props;

  if (!rg) {
    throw new SeidrError("RadioGroupRoot requires an instance coordinator");
  }

  const rootRef = isRef(userRef) ? composeRefs(rg.rootRef, userRef) : rg.rootRef;
  if (isRef(userRef) && getComponentScope()) {
    onUnmounted(() => {
      rg.rootRef(null);
      userRef(null);
    });
  }

  return $(
    as,
    {
      id: id ?? rg.id,
      ...rg.ariaProps,
      ...rg.dataset,
      dataOrientation: rg.orientation,
      dataComponent,
      dataPart,
      ...rest,
      ref: rootRef,
    } as SeidrElementProps<T>,
    children,
  );
}
