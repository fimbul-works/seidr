import { isUndef } from "@fimbul-works/hvat";
import { $, type SeidrChild, type SeidrElementTagNameMap } from "@fimbul-works/seidr";
import { RadioGroupDescription, type RadioGroupDescriptionProps } from "./radio-group-description.js";
import { RadioGroupErrorMessage, type RadioGroupErrorMessageProps } from "./radio-group-error-message.js";
import { RadioGroupItem, type RadioGroupItemProps } from "./radio-group-item.js";
import { RadioGroupItemControl, type RadioGroupItemControlProps } from "./radio-group-item-control.js";
import { RadioGroupItemDescription, type RadioGroupItemDescriptionProps } from "./radio-group-item-description.js";
import { RadioGroupItemIndicator, type RadioGroupItemIndicatorProps } from "./radio-group-item-indicator.js";
import { RadioGroupItemInput, type RadioGroupItemInputProps } from "./radio-group-item-input.js";
import { RadioGroupItemLabel, type RadioGroupItemLabelProps } from "./radio-group-item-label.js";
import { RadioGroupLabel, type RadioGroupLabelProps } from "./radio-group-label.js";
import { RadioGroupRoot, type RadioGroupRootProps } from "./radio-group-root.js";
import type {
  RadioGroupInstance,
  RadioGroupItemHelperProps,
  RadioGroupItemInstance,
  UseRadioGroupItemOptions,
  UseRadioGroupOptions,
} from "./types.js";
import { useRadioGroup } from "./use-radio-group.js";
import { useRadioGroupItem } from "./use-radio-group-item.js";

/**
 * Creates a RadioGroup state coordinator instance with pre-bound compound element helpers.
 */
export function createRadioGroup(options: UseRadioGroupOptions = {}): RadioGroupInstance {
  const instance = useRadioGroup(options);

  const createItem = (itemOptions: UseRadioGroupItemOptions): RadioGroupItemInstance => {
    const itemInstance = useRadioGroupItem(instance, itemOptions);

    const Root = <T extends keyof SeidrElementTagNameMap = "div">(
      props?: Omit<RadioGroupItemProps<T>, "instance">,
      children?: SeidrChild,
    ) => RadioGroupItem<T>({ instance: itemInstance, ...props } as RadioGroupItemProps<T>, children);

    const Input = (props?: Omit<RadioGroupItemInputProps, "instance">) =>
      RadioGroupItemInput({ instance: itemInstance, ...props });

    const Control = <T extends keyof SeidrElementTagNameMap = "div">(
      props?: Omit<RadioGroupItemControlProps<T>, "instance">,
      children?: SeidrChild,
    ) => RadioGroupItemControl<T>({ instance: itemInstance, ...props } as RadioGroupItemControlProps<T>, children);

    const Indicator = <T extends keyof SeidrElementTagNameMap = "div">(
      props?: Omit<RadioGroupItemIndicatorProps<T>, "instance">,
      children?: SeidrChild,
    ) => RadioGroupItemIndicator<T>({ instance: itemInstance, ...props } as RadioGroupItemIndicatorProps<T>, children);

    const Label = <T extends keyof SeidrElementTagNameMap = "label">(
      props?: Omit<RadioGroupItemLabelProps<T>, "instance">,
      children?: SeidrChild,
    ) => RadioGroupItemLabel<T>({ instance: itemInstance, ...props } as RadioGroupItemLabelProps<T>, children);

    const Description = <T extends keyof SeidrElementTagNameMap = "span">(
      props?: Omit<RadioGroupItemDescriptionProps<T>, "instance">,
      children?: SeidrChild,
    ) =>
      RadioGroupItemDescription<T>({ instance: itemInstance, ...props } as RadioGroupItemDescriptionProps<T>, children);

    return {
      ...itemInstance,
      Root,
      Item: Root,
      Input,
      ItemInput: Input,
      Control,
      ItemControl: Control,
      Indicator,
      ItemIndicator: Indicator,
      Label,
      ItemLabel: Label,
      Description,
      ItemDescription: Description,
    };
  };

  return {
    ...instance,
    createItem,
    Root: <T extends keyof SeidrElementTagNameMap = "div">(
      props?: Omit<RadioGroupRootProps<T>, "instance">,
      children?: SeidrChild,
    ) => RadioGroupRoot<T>({ instance, ...props } as RadioGroupRootProps<T>, children),
    Label: <T extends keyof SeidrElementTagNameMap = "span">(
      props?: Omit<RadioGroupLabelProps<T>, "instance">,
      children?: SeidrChild,
    ) => RadioGroupLabel<T>({ instance, ...props } as RadioGroupLabelProps<T>, children),
    Description: <T extends keyof SeidrElementTagNameMap = "span">(
      props?: Omit<RadioGroupDescriptionProps<T>, "instance">,
      children?: SeidrChild,
    ) => RadioGroupDescription<T>({ instance, ...props } as RadioGroupDescriptionProps<T>, children),
    ErrorMessage: <T extends keyof SeidrElementTagNameMap = "span">(
      props?: Omit<RadioGroupErrorMessageProps<T>, "instance">,
      children?: SeidrChild,
    ) => RadioGroupErrorMessage<T>({ instance, ...props } as RadioGroupErrorMessageProps<T>, children),
    Item: <T extends keyof SeidrElementTagNameMap = "div">(
      itemOptionsOrProps: RadioGroupItemHelperProps<T>,
      children?: SeidrChild,
    ): SeidrElementTagNameMap[T] => {
      const {
        value,
        disabled,
        id,
        label,
        description,
        indicator,
        itemProps,
        inputProps,
        controlProps,
        indicatorProps,
        labelProps,
        descriptionProps,
        contentProps,
        ...rootProps
      } = itemOptionsOrProps;

      const itemInstance = useRadioGroupItem(instance, { value, disabled, id });

      if (!isUndef(children)) {
        return RadioGroupItem<T>(
          { instance: itemInstance, ...(itemProps ?? {}), ...rootProps } as RadioGroupItemProps<T>,
          children,
        );
      }

      const labelEl = !isUndef(label)
        ? RadioGroupItemLabel({ instance: itemInstance, ...(labelProps ?? {}) }, label)
        : null;
      const descEl = !isUndef(description)
        ? RadioGroupItemDescription({ instance: itemInstance, ...(descriptionProps ?? {}) }, description)
        : null;

      const textContent =
        contentProps || (labelEl && descEl)
          ? $("div", { ...(contentProps ?? {}) }, [labelEl, descEl])
          : (labelEl ?? descEl);

      return RadioGroupItem<T>(
        { instance: itemInstance, ...(itemProps ?? {}), ...rootProps } as RadioGroupItemProps<T>,
        [
          RadioGroupItemInput({ instance: itemInstance, ...(inputProps ?? {}) }),
          RadioGroupItemControl({ instance: itemInstance, ...(controlProps ?? {}) }, [
            RadioGroupItemIndicator({ instance: itemInstance, ...(indicatorProps ?? {}) }, indicator),
          ]),
          textContent,
        ],
      );
    },
  };
}
