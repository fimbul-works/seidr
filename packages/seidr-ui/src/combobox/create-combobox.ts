import { isStr } from "@fimbul-works/hvat";
import type { DerivedValue, SeidrChild, SeidrElementTagNameMap } from "@fimbul-works/seidr";
import { DATA_COMPONENT_COMBOBOX } from "../constants.js";
import type { FormControlDescriptionProps } from "../form-control/form-control-description.js";
import { FormControlDescription } from "../form-control/form-control-description.js";
import type { FormControlErrorMessageProps } from "../form-control/form-control-error-message.js";
import { FormControlErrorMessage } from "../form-control/form-control-error-message.js";
import { ListboxItem } from "../listbox/listbox-item.js";
import { ListboxItemDescription } from "../listbox/listbox-item-description.js";
import { ListboxItemIndicator } from "../listbox/listbox-item-indicator.js";
import { ListboxItemLabel } from "../listbox/listbox-item-label.js";
import { ListboxSection } from "../listbox/listbox-section.js";
import { ListboxSectionLabel } from "../listbox/listbox-section-label.js";
import type {
  ListboxItemDescriptionProps,
  ListboxItemIndicatorProps,
  ListboxItemLabelProps,
  ListboxItemProps,
  ListboxSectionLabelProps,
  ListboxSectionProps,
  UseListboxItemOptions,
} from "../listbox/types.js";
import { useListboxItem } from "../listbox/use-listbox-item.js";
import { PopperArrow } from "../popper/popper-arrow.js";
import type { PopperArrowProps } from "../popper/types.js";
import { createCollectionListHelper } from "../utils/collection.js";
import { createOverlayPortal } from "../utils/portal.js";
import { ComboboxContent } from "./combobox-content.js";
import { ComboboxControl } from "./combobox-control.js";
import { ComboboxHiddenSelect } from "./combobox-hidden-select.js";
import { ComboboxIcon } from "./combobox-icon.js";
import { ComboboxInput } from "./combobox-input.js";
import { ComboboxLabel } from "./combobox-label.js";
import { ComboboxListbox } from "./combobox-listbox.js";
import { ComboboxRoot } from "./combobox-root.js";
import { ComboboxTrigger } from "./combobox-trigger.js";
import type {
  ComboboxArrowProps,
  ComboboxContentProps,
  ComboboxControlProps,
  ComboboxDescriptionProps,
  ComboboxErrorMessageProps,
  ComboboxHiddenSelectProps,
  ComboboxIconProps,
  ComboboxInputProps,
  ComboboxInstance,
  ComboboxItemData,
  ComboboxItemDescriptionProps,
  ComboboxItemIndicatorProps,
  ComboboxItemInstance,
  ComboboxItemLabelProps,
  ComboboxItemProps,
  ComboboxLabelProps,
  ComboboxListboxProps,
  ComboboxRootProps,
  ComboboxSectionData,
  ComboboxSectionLabelProps,
  ComboboxSectionProps,
  ComboboxTriggerProps,
  UseComboboxOptions,
} from "./types.js";
import { useCombobox } from "./use-combobox.js";

/**
 * Creates a headless Combobox state coordinator with pre-bound compound element helpers (Tier 2).
 */
export function createCombobox<Option = unknown, OptGroup = unknown>(
  options: UseComboboxOptions<Option, OptGroup>,
): ComboboxInstance<Option> {
  const instance = useCombobox<Option, OptGroup>(options);

  const createItem = (itemOptions: UseListboxItemOptions): ComboboxItemInstance => {
    const itemResult = useListboxItem(instance.listbox, itemOptions);

    const Root = <T extends keyof SeidrElementTagNameMap = "li">(
      itemProps: Omit<ComboboxItemProps<T>, "instance" | "value"> = {} as Omit<
        ComboboxItemProps<T>,
        "instance" | "value"
      >,
      children?: SeidrChild,
    ) =>
      ListboxItem(
        {
          instance: itemResult,
          listbox: instance.listbox,
          value: itemOptions.value,
          dataComponent: DATA_COMPONENT_COMBOBOX,
          ...itemProps,
        } as ListboxItemProps<T>,
        children,
      );

    const Label = <T extends keyof SeidrElementTagNameMap = "div">(
      labelProps: Omit<ComboboxItemLabelProps<T>, "instance"> = {} as Omit<ComboboxItemLabelProps<T>, "instance">,
      children?: SeidrChild,
    ) =>
      ListboxItemLabel(
        {
          instance: itemResult,
          dataComponent: DATA_COMPONENT_COMBOBOX,
          ...labelProps,
        } as ListboxItemLabelProps<T>,
        children,
      );

    const Description = <T extends keyof SeidrElementTagNameMap = "div">(
      descProps: Omit<ComboboxItemDescriptionProps<T>, "instance"> = {} as Omit<
        ComboboxItemDescriptionProps<T>,
        "instance"
      >,
      children?: SeidrChild,
    ) =>
      ListboxItemDescription(
        {
          instance: itemResult,
          dataComponent: DATA_COMPONENT_COMBOBOX,
          ...descProps,
        } as ListboxItemDescriptionProps<T>,
        children,
      );

    const Indicator = <T extends keyof SeidrElementTagNameMap = "div">(
      indProps: Omit<ComboboxItemIndicatorProps<T>, "instance"> = {} as Omit<ComboboxItemIndicatorProps<T>, "instance">,
      children?: SeidrChild,
    ) =>
      ListboxItemIndicator(
        {
          instance: itemResult,
          dataComponent: DATA_COMPONENT_COMBOBOX,
          ...indProps,
        } as ListboxItemIndicatorProps<T>,
        children,
      );

    return {
      ...itemResult,
      Root,
      Item: Root,
      Label,
      ItemLabel: Label,
      Description,
      ItemDescription: Description,
      Indicator,
      ItemIndicator: Indicator,
    };
  };

  const Root = <T extends keyof SeidrElementTagNameMap = "div">(
    props: Omit<ComboboxRootProps<T>, "instance"> = {} as Omit<ComboboxRootProps<T>, "instance">,
    children?: SeidrChild,
  ) => ComboboxRoot({ instance, dataComponent: DATA_COMPONENT_COMBOBOX, ...props } as ComboboxRootProps<T>, children);

  const Label = <T extends keyof SeidrElementTagNameMap = "label">(
    props: Omit<ComboboxLabelProps<T>, "instance"> = {} as Omit<ComboboxLabelProps<T>, "instance">,
    children?: SeidrChild,
  ) => ComboboxLabel({ instance, dataComponent: DATA_COMPONENT_COMBOBOX, ...props } as ComboboxLabelProps<T>, children);

  const Control = <T extends keyof SeidrElementTagNameMap = "div">(
    props: Omit<ComboboxControlProps<T>, "instance"> = {} as Omit<ComboboxControlProps<T>, "instance">,
    children?: SeidrChild,
  ) =>
    ComboboxControl(
      { instance, dataComponent: DATA_COMPONENT_COMBOBOX, ...props } as ComboboxControlProps<T>,
      children,
    );

  const Input = <T extends keyof SeidrElementTagNameMap = "input">(
    props: Omit<ComboboxInputProps<T>, "instance"> = {} as Omit<ComboboxInputProps<T>, "instance">,
  ) => ComboboxInput({ instance, dataComponent: DATA_COMPONENT_COMBOBOX, ...props } as ComboboxInputProps<T>);

  const Trigger = <T extends keyof SeidrElementTagNameMap = "button">(
    props: Omit<ComboboxTriggerProps<T>, "instance"> = {} as Omit<ComboboxTriggerProps<T>, "instance">,
    children?: SeidrChild,
  ) =>
    ComboboxTrigger(
      { instance, dataComponent: DATA_COMPONENT_COMBOBOX, ...props } as ComboboxTriggerProps<T>,
      children,
    );

  const Icon = <T extends keyof SeidrElementTagNameMap = "span">(
    props: Omit<ComboboxIconProps<T>, "instance"> = {} as Omit<ComboboxIconProps<T>, "instance">,
    children?: SeidrChild,
  ) => ComboboxIcon({ instance, dataComponent: DATA_COMPONENT_COMBOBOX, ...props } as ComboboxIconProps<T>, children);

  const Portal = createOverlayPortal({
    defaultTarget: instance.portalTarget,
    name: "ComboboxPortal",
  });

  const Content = <T extends keyof SeidrElementTagNameMap = "div">(
    props: Omit<ComboboxContentProps<T>, "instance"> = {} as Omit<ComboboxContentProps<T>, "instance">,
    children?: SeidrChild,
  ) =>
    ComboboxContent(
      { instance, dataComponent: DATA_COMPONENT_COMBOBOX, ...props } as ComboboxContentProps<T>,
      children,
    );

  const Listbox = <T extends keyof SeidrElementTagNameMap = "ul">(
    props: Omit<ComboboxListboxProps<T>, "instance"> = {} as Omit<ComboboxListboxProps<T>, "instance">,
    children?: SeidrChild,
  ) =>
    ComboboxListbox(
      { instance, dataComponent: DATA_COMPONENT_COMBOBOX, ...props } as ComboboxListboxProps<T>,
      children,
    );

  const Item = <T extends keyof SeidrElementTagNameMap = "li">(
    props: Omit<ComboboxItemProps<T>, "instance"> & { value: string },
    children?: SeidrChild,
  ) => {
    const itemInstance = useListboxItem(instance.listbox, {
      value: props.value,
      disabled: props.disabled,
      textValue: props.textValue,
      id: isStr(props.id) ? props.id : undefined,
    });
    return ListboxItem(
      { instance: itemInstance, dataComponent: DATA_COMPONENT_COMBOBOX, ...props } as ListboxItemProps<T>,
      children,
    );
  };

  const Section = <T extends keyof SeidrElementTagNameMap = "div">(
    props: ComboboxSectionProps<T> = {} as ComboboxSectionProps<T>,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] =>
    ListboxSection<T>({ dataComponent: DATA_COMPONENT_COMBOBOX, ...props } as ListboxSectionProps<T>, children);

  const SectionLabel = <T extends keyof SeidrElementTagNameMap = "span">(
    props: ComboboxSectionLabelProps<T> = {} as ComboboxSectionLabelProps<T>,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] =>
    ListboxSectionLabel<T>(
      { dataComponent: DATA_COMPONENT_COMBOBOX, ...props } as ListboxSectionLabelProps<T>,
      children,
    );

  const HiddenSelect = (props: Omit<ComboboxHiddenSelectProps, "instance"> = {}) =>
    ComboboxHiddenSelect({
      instance,
      dataComponent: DATA_COMPONENT_COMBOBOX,
      ...props,
    } as ComboboxHiddenSelectProps);

  const Arrow = <T extends keyof SeidrElementTagNameMap = "div">(
    props: Omit<ComboboxArrowProps<T>, "instance"> = {} as Omit<ComboboxArrowProps<T>, "instance">,
  ): SeidrElementTagNameMap[T] =>
    PopperArrow<T>({
      instance: instance.popper,
      dataComponent: DATA_COMPONENT_COMBOBOX,
      ...props,
    } as PopperArrowProps<T>);

  const Description = <T extends keyof SeidrElementTagNameMap = "div">(
    props: Omit<ComboboxDescriptionProps<T>, "instance"> = {} as Omit<ComboboxDescriptionProps<T>, "instance">,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] =>
    FormControlDescription<T>(
      {
        instance: instance.formControl,
        dataComponent: DATA_COMPONENT_COMBOBOX,
        ...props,
      } as FormControlDescriptionProps<T>,
      children,
    );

  const ErrorMessage = <T extends keyof SeidrElementTagNameMap = "div">(
    props: Omit<ComboboxErrorMessageProps<T>, "instance"> = {} as Omit<ComboboxErrorMessageProps<T>, "instance">,
    children?: SeidrChild,
  ): DerivedValue<SeidrElementTagNameMap[T] | null> =>
    FormControlErrorMessage<T>(
      {
        instance: instance.formControl,
        dataComponent: DATA_COMPONENT_COMBOBOX,
        ...props,
      } as FormControlErrorMessageProps<T>,
      children,
    );

  const ListHelper = createCollectionListHelper<
    ComboboxItemData<Option>,
    ComboboxSectionData<Option>,
    ComboboxItemInstance,
    Omit<ComboboxItemProps, "instance" | "value">
  >({
    createItem,
    Item,
    Section,
    SectionLabel,
  });

  return {
    ...instance,
    createItem,
    Root,
    Label,
    Control,
    Input,
    Trigger,
    Icon,
    Portal,
    Content,
    Listbox,
    Item,
    Section,
    SectionLabel,
    HiddenSelect,
    Arrow,
    Description,
    ErrorMessage,
    List: ListHelper,
  };
}
