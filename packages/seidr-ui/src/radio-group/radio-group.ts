import { isUndef } from "@fimbul-works/hvat";
import {
  $,
  createComponent,
  isObservable,
  List,
  type ReactiveValue,
  type SeidrChild,
  Show,
  unwrapValue,
  wrapValue,
} from "@fimbul-works/seidr";
import { combineReactive } from "../utils/reactive.js";
import { createRadioGroup } from "./create-radio-group.js";
import type { RadioGroupDescriptionProps } from "./radio-group-description.js";
import type { RadioGroupErrorMessageProps } from "./radio-group-error-message.js";
import type { RadioGroupLabelProps } from "./radio-group-label.js";
import type { RadioGroupRootProps } from "./radio-group-root.js";
import type { RadioGroupItemDescriptor, UseRadioGroupOptions } from "./types.js";

export interface RadioGroupProps extends UseRadioGroupOptions {
  /** Optional class name for the root container. */
  className?: ReactiveValue<string>;

  /** Accessible group label text or element. */
  label?: SeidrChild;

  /** Optional group description text or element. */
  description?: SeidrChild;

  /** Optional group error message text or element. */
  errorMessage?: SeidrChild;

  /** Declarative list of items to render, supports static arrays or reactive observable arrays. */
  items?: ReactiveValue<RadioGroupItemDescriptor[]>;

  /** Props passed to RadioGroup.Root. */
  rootProps?: Omit<RadioGroupRootProps, "instance">;

  /** Props passed to RadioGroup.Label. */
  labelProps?: Omit<RadioGroupLabelProps, "instance">;

  /** Props passed to RadioGroup.Description. */
  descriptionProps?: Omit<RadioGroupDescriptionProps, "instance">;

  /** Props passed to RadioGroup.ErrorMessage. */
  errorMessageProps?: Omit<RadioGroupErrorMessageProps, "instance">;
}

/**
 * Unified all-in-one RadioGroup factory function.
 * Creates an accessible radio group with full WAI-ARIA and form-control integration in one call.
 * Supports static item arrays or reactive observable arrays (dynamic radio groups).
 */
export const RadioGroup = createComponent((props: RadioGroupProps = {}) => {
  const {
    className,
    label,
    description,
    errorMessage,
    items,
    rootProps = {},
    labelProps = {},
    descriptionProps = {},
    errorMessageProps = {},
    ...radioGroupOptions
  } = props;

  const rg = createRadioGroup(radioGroupOptions);

  const itemElements: SeidrChild = isObservable<RadioGroupItemDescriptor[]>(items)
    ? List(
        items,
        (item) => item.value,
        (itemVal) => {
          const initial = itemVal();
          const itemDisabled = combineReactive([itemVal, initial.disabled], () =>
            Boolean(unwrapValue(itemVal().disabled)),
          );
          const itemInst = rg.createItem({
            value: initial.value,
            disabled: itemDisabled,
            id: initial.id,
          });

          const hasLabel = combineReactive([itemVal, initial.label], () => !isUndef(unwrapValue(itemVal().label)));
          const labelChild = combineReactive([itemVal, initial.label], () => unwrapValue(itemVal().label) ?? null);
          const hasDesc = combineReactive(
            [itemVal, initial.description],
            () => !isUndef(unwrapValue(itemVal().description)),
          );
          const descChild = combineReactive(
            [itemVal, initial.description],
            () => unwrapValue(itemVal().description) ?? null,
          );
          const indicatorChild = combineReactive(
            [itemVal, initial.indicator],
            () => unwrapValue(itemVal().indicator) ?? null,
          );

          const labelEl = Show(wrapValue(hasLabel), () => itemInst.Label(initial.labelProps, labelChild));
          const descEl = Show(wrapValue(hasDesc), () => itemInst.Description(initial.descriptionProps, descChild));

          const hasTextWrapper = Boolean(
            initial.contentProps || (!isUndef(initial.label) && !isUndef(initial.description)),
          );
          const textContent: SeidrChild = hasTextWrapper
            ? $("div", { ...(initial.contentProps ?? {}) }, [labelEl, descEl])
            : [labelEl, descEl];

          return itemInst.Root(initial.itemProps, [
            itemInst.Input(initial.inputProps),
            itemInst.Control(initial.controlProps, [itemInst.Indicator(initial.indicatorProps, indicatorChild)]),
            textContent,
          ]);
        },
      )
    : (items?.map((item) => rg.Item({ ...item })) ?? []);

  const renderedItems = Array.isArray(itemElements) ? itemElements : [itemElements];

  return rg.Root({ className, ...rootProps }, [
    !isUndef(label) ? rg.Label(labelProps, label) : null,
    !isUndef(description) ? rg.Description(descriptionProps, description) : null,
    !isUndef(errorMessage) ? rg.ErrorMessage(errorMessageProps, errorMessage) : null,
    ...renderedItems,
  ]);
}, "RadioGroup");
