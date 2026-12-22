import {
  $,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_NUMBER_FIELD } from "../constants.js";
import { composeEventHandlers } from "../utils/events.js";
import { combineReactive, toARIABool, toDataAttr } from "../utils/reactive.js";
import type { NumberFieldTriggerOptions } from "./types.js";

export interface NumberFieldTriggerConfig {
  componentName: string;
  direction: 1 | -1;
  defaultDataPart: string;
  defaultLabel: string;
}

/**
 * Shared internal implementation for NumberFieldIncrementTrigger and NumberFieldDecrementTrigger.
 */
export function renderNumberFieldTrigger<T extends keyof SeidrElementTagNameMap = "button">(
  config: NumberFieldTriggerConfig,
  props: NumberFieldTriggerOptions<T> & Omit<SeidrElementProps<T>, "tabIndex" | "disabled">,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const { componentName, direction, defaultDataPart, defaultLabel } = config;
  const {
    as = "button" as T,
    instance: nf,
    tabIndex = -1,
    disabled: localDisabled,
    onclick,
    dataComponent = DATA_COMPONENT_NUMBER_FIELD,
    dataPart = defaultDataPart,
    ...rest
  } = props;

  if (!nf) {
    throw new SeidrError(`${componentName} requires an instance coordinator`);
  }

  const isDisabled = combineReactive(
    [nf.formControl.isDisabled, nf.formControl.isReadOnly, nf.rawValue, localDisabled],
    () => {
      if (
        unwrapValue(nf.formControl.isDisabled) ||
        unwrapValue(nf.formControl.isReadOnly) ||
        unwrapValue(localDisabled)
      ) {
        return true;
      }
      const raw = unwrapValue(nf.rawValue);
      if (Number.isNaN(raw)) {
        return false;
      }
      return direction > 0 ? raw >= nf.maxValue : raw <= nf.minValue;
    },
  );

  const handleClick = composeEventHandlers<PointerEvent>(
    onclick,
    () => {
      if (unwrapValue(isDisabled)) return;
      nf.varyValue(direction * nf.step);
      nf.inputRef()?.focus({ preventScroll: true });
    },
    { checkDefaultPrevented: true },
  );

  return $<T>(
    as,
    {
      type: as === "button" ? "button" : undefined,
      ...rest,
      disabled: as === "button" ? isDisabled : undefined,
      ariaDisabled: as === "button" ? undefined : toARIABool(isDisabled),
      tabIndex,
      ariaControls: nf.formControl.fieldId,
      dataDisabled: toDataAttr(isDisabled),
      dataComponent,
      dataPart,
      onclick: handleClick,
    } as SeidrElementProps<T>,
    children ?? defaultLabel,
  );
}
