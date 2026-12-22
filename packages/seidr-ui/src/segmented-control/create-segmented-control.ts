import { isArr, isUndef } from "@fimbul-works/hvat";
import {
  $,
  createValue,
  isValue,
  List,
  type ReactiveValue,
  type SeidrChild,
  type SeidrElementTagNameMap,
  Show,
  unwrapValue,
  wrapValue,
} from "@fimbul-works/seidr";
import { combineReactive } from "../utils/reactive.js";
import { SegmentedControlDescription, type SegmentedControlDescriptionProps } from "./segmented-control-description.js";
import {
  SegmentedControlErrorMessage,
  type SegmentedControlErrorMessageProps,
} from "./segmented-control-error-message.js";
import { SegmentedControlIndicator, type SegmentedControlIndicatorProps } from "./segmented-control-indicator.js";
import { SegmentedControlItem, type SegmentedControlItemProps } from "./segmented-control-item.js";
import {
  SegmentedControlItemControl,
  type SegmentedControlItemControlProps,
} from "./segmented-control-item-control.js";
import {
  SegmentedControlItemDescription,
  type SegmentedControlItemDescriptionProps,
} from "./segmented-control-item-description.js";
import {
  SegmentedControlItemIndicator,
  type SegmentedControlItemIndicatorProps,
} from "./segmented-control-item-indicator.js";
import { SegmentedControlItemInput, type SegmentedControlItemInputProps } from "./segmented-control-item-input.js";
import { SegmentedControlItemLabel, type SegmentedControlItemLabelProps } from "./segmented-control-item-label.js";
import { SegmentedControlLabel, type SegmentedControlLabelProps } from "./segmented-control-label.js";
import { SegmentedControlRoot, type SegmentedControlRootProps } from "./segmented-control-root.js";
import type {
  SegmentedControlInstance,
  SegmentedControlItemDescriptor,
  SegmentedControlItemHelperProps,
  SegmentedControlItemInstance,
  SegmentedControlListRenderOptions,
  UseSegmentedControlItemOptions,
  UseSegmentedControlOptions,
} from "./types.js";
import { useSegmentedControl } from "./use-segmented-control.js";
import { useSegmentedControlItem } from "./use-segmented-control-item.js";

/**
 * Creates a SegmentedControl state coordinator instance with pre-bound compound element helpers.
 */
export function createSegmentedControl(options: UseSegmentedControlOptions = {}): SegmentedControlInstance {
  const instance = useSegmentedControl(options);

  const createItem = (itemOptions: UseSegmentedControlItemOptions): SegmentedControlItemInstance => {
    const itemInstance = useSegmentedControlItem(instance, itemOptions);

    const Root = <T extends keyof SeidrElementTagNameMap = "div">(
      props?: Omit<SegmentedControlItemProps<T>, "instance">,
      children?: SeidrChild,
    ) => SegmentedControlItem<T>({ instance: itemInstance, ...props } as SegmentedControlItemProps<T>, children);

    const Input = (props?: Omit<SegmentedControlItemInputProps, "instance">) =>
      SegmentedControlItemInput({ instance: itemInstance, ...props });

    const Control = <T extends keyof SeidrElementTagNameMap = "div">(
      props?: Omit<SegmentedControlItemControlProps<T>, "instance">,
      children?: SeidrChild,
    ) =>
      SegmentedControlItemControl<T>(
        { instance: itemInstance, ...props } as SegmentedControlItemControlProps<T>,
        children,
      );

    const Indicator = <T extends keyof SeidrElementTagNameMap = "div">(
      props?: Omit<SegmentedControlItemIndicatorProps<T>, "instance">,
      children?: SeidrChild,
    ) =>
      SegmentedControlItemIndicator<T>(
        { instance: itemInstance, ...props } as SegmentedControlItemIndicatorProps<T>,
        children,
      );

    const Label = <T extends keyof SeidrElementTagNameMap = "label">(
      props?: Omit<SegmentedControlItemLabelProps<T>, "instance">,
      children?: SeidrChild,
    ) =>
      SegmentedControlItemLabel<T>({ instance: itemInstance, ...props } as SegmentedControlItemLabelProps<T>, children);

    const Description = <T extends keyof SeidrElementTagNameMap = "span">(
      props?: Omit<SegmentedControlItemDescriptionProps<T>, "instance">,
      children?: SeidrChild,
    ) =>
      SegmentedControlItemDescription<T>(
        { instance: itemInstance, ...props } as SegmentedControlItemDescriptionProps<T>,
        children,
      );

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

  const Item = <T extends keyof SeidrElementTagNameMap = "div">(
    itemOptionsOrProps: SegmentedControlItemHelperProps<T>,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] => {
    const {
      value,
      disabled,
      id,
      label,
      description,
      indicator,
      control = true,
      itemProps,
      inputProps,
      controlProps,
      indicatorProps,
      labelProps,
      descriptionProps,
      contentProps,
      ...rootProps
    } = itemOptionsOrProps;

    const itemInstance = useSegmentedControlItem(instance, { value, disabled, id });

    if (!isUndef(children)) {
      return SegmentedControlItem<T>(
        { instance: itemInstance, ...itemProps, ...rootProps } as SegmentedControlItemProps<T>,
        [
          SegmentedControlItemInput({ instance: itemInstance, ...inputProps }),
          ...(isArr(children) ? children : [children]),
        ],
      );
    }

    const labelEl = !isUndef(label)
      ? SegmentedControlItemLabel({ instance: itemInstance, ...labelProps }, label)
      : null;
    const descEl = !isUndef(description)
      ? SegmentedControlItemDescription({ instance: itemInstance, ...descriptionProps }, description)
      : null;

    const textContent =
      contentProps || (labelEl && descEl) ? $("div", { ...contentProps }, [labelEl, descEl]) : (labelEl ?? descEl);

    const controlEl = control
      ? SegmentedControlItemControl({ instance: itemInstance, ...controlProps }, [
          SegmentedControlItemIndicator({ instance: itemInstance, ...indicatorProps }, indicator),
        ])
      : null;

    return SegmentedControlItem<T>(
      { instance: itemInstance, ...itemProps, ...rootProps } as SegmentedControlItemProps<T>,
      [SegmentedControlItemInput({ instance: itemInstance, ...inputProps }), controlEl, textContent],
    );
  };

  const ListComponent = (
    itemsProp: ReactiveValue<SegmentedControlItemDescriptor[]>,
    listOptions: SegmentedControlListRenderOptions = {},
  ): SeidrChild => {
    const { renderItem, itemProps } = listOptions;

    if (!isValue<SegmentedControlItemDescriptor[]>(itemsProp)) {
      if (!renderItem) {
        return itemsProp.map((descriptor) =>
          Item({
            ...itemProps,
            ...descriptor,
            itemProps: { ...itemProps?.itemProps, ...descriptor.itemProps },
            inputProps: { ...itemProps?.inputProps, ...descriptor.inputProps },
            controlProps: { ...itemProps?.controlProps, ...descriptor.controlProps },
            indicatorProps: { ...itemProps?.indicatorProps, ...descriptor.indicatorProps },
            labelProps: { ...itemProps?.labelProps, ...descriptor.labelProps },
            descriptionProps: { ...itemProps?.descriptionProps, ...descriptor.descriptionProps },
            contentProps:
              itemProps?.contentProps || descriptor.contentProps
                ? { ...itemProps?.contentProps, ...descriptor.contentProps }
                : undefined,
          }),
        );
      }

      return itemsProp.map((descriptor) => {
        const itemDisabled = combineReactive([descriptor.disabled, itemProps?.disabled], () =>
          Boolean(unwrapValue(descriptor.disabled ?? itemProps?.disabled)),
        );
        const itemInst = createItem({
          value: descriptor.value,
          disabled: itemDisabled,
          id: descriptor.id ?? itemProps?.id,
        });
        return renderItem(createValue(descriptor, { hydrate: false }), descriptor.value, itemInst);
      });
    }

    return List<SegmentedControlItemDescriptor, string>(
      itemsProp,
      (item) => item.value,
      (itemVal) => {
        const initial = itemVal();
        const itemKey = initial.value;
        const itemDisabled = combineReactive([itemVal, initial.disabled, itemProps?.disabled], () =>
          Boolean(unwrapValue(itemVal().disabled ?? itemProps?.disabled)),
        );
        const itemInst = createItem({
          value: itemKey,
          disabled: itemDisabled,
          id: initial.id ?? itemProps?.id,
        });

        if (renderItem) {
          return renderItem(itemVal, itemKey, itemInst);
        }

        const mergedItemProps = { ...itemProps?.itemProps, ...initial.itemProps };
        const mergedInputProps = { ...itemProps?.inputProps, ...initial.inputProps };
        const mergedControlProps = { ...itemProps?.controlProps, ...initial.controlProps };
        const mergedIndicatorProps = { ...itemProps?.indicatorProps, ...initial.indicatorProps };
        const mergedLabelProps = { ...itemProps?.labelProps, ...initial.labelProps };
        const mergedDescProps = { ...itemProps?.descriptionProps, ...initial.descriptionProps };
        const mergedContentProps =
          itemProps?.contentProps || initial.contentProps
            ? { ...itemProps?.contentProps, ...initial.contentProps }
            : undefined;

        const control = initial.control ?? itemProps?.control ?? true;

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
          [itemVal, initial.indicator, itemProps?.indicator],
          () => unwrapValue(itemVal().indicator ?? itemProps?.indicator) ?? null,
        );

        const labelEl = Show(wrapValue(hasLabel), () => itemInst.Label(mergedLabelProps, labelChild));
        const descEl = Show(wrapValue(hasDesc), () => itemInst.Description(mergedDescProps, descChild));

        const hasTextWrapper = Boolean(
          mergedContentProps || (!isUndef(initial.label) && !isUndef(initial.description)),
        );
        const textContent: SeidrChild = hasTextWrapper
          ? $("div", { ...mergedContentProps }, [labelEl, descEl])
          : [labelEl, descEl];

        const controlEl = control
          ? itemInst.Control(mergedControlProps, [itemInst.Indicator(mergedIndicatorProps, indicatorChild)])
          : null;

        return itemInst.Root(mergedItemProps, [itemInst.Input(mergedInputProps), controlEl, textContent]);
      },
    );
  };

  return {
    ...instance,
    createItem,
    Root: <T extends keyof SeidrElementTagNameMap = "div">(
      props?: Omit<SegmentedControlRootProps<T>, "instance">,
      children?: SeidrChild,
    ) => SegmentedControlRoot<T>({ instance, ...props } as SegmentedControlRootProps<T>, children),
    Indicator: <T extends keyof SeidrElementTagNameMap = "div">(
      props?: Omit<SegmentedControlIndicatorProps<T>, "instance">,
      children?: SeidrChild,
    ) => SegmentedControlIndicator<T>({ instance, ...props } as SegmentedControlIndicatorProps<T>, children),
    Label: <T extends keyof SeidrElementTagNameMap = "span">(
      props?: Omit<SegmentedControlLabelProps<T>, "instance">,
      children?: SeidrChild,
    ) => SegmentedControlLabel<T>({ instance, ...props } as SegmentedControlLabelProps<T>, children),
    Description: <T extends keyof SeidrElementTagNameMap = "span">(
      props?: Omit<SegmentedControlDescriptionProps<T>, "instance">,
      children?: SeidrChild,
    ) => SegmentedControlDescription<T>({ instance, ...props } as SegmentedControlDescriptionProps<T>, children),
    ErrorMessage: <T extends keyof SeidrElementTagNameMap = "span">(
      props?: Omit<SegmentedControlErrorMessageProps<T>, "instance">,
      children?: SeidrChild,
    ) => SegmentedControlErrorMessage<T>({ instance, ...props } as SegmentedControlErrorMessageProps<T>, children),
    Item,
    List: ListComponent,
  };
}
