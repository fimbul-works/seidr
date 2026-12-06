import { isStr } from "@fimbul-works/hvat";
import type { DerivedValue, SeidrChild, SeidrElementTagNameMap } from "@fimbul-works/seidr";
import { DATA_COMPONENT_SELECT } from "../constants.js";
import { FormControlDescription, type FormControlDescriptionProps } from "../form-control/form-control-description.js";
import {
  FormControlErrorMessage,
  type FormControlErrorMessageProps,
} from "../form-control/form-control-error-message.js";
import { ListboxItem } from "../listbox/listbox-item.js";
import { ListboxItemDescription } from "../listbox/listbox-item-description.js";
import { ListboxItemIndicator } from "../listbox/listbox-item-indicator.js";
import { ListboxItemLabel } from "../listbox/listbox-item-label.js";
import { ListboxSection } from "../listbox/listbox-section.js";
import { ListboxSectionLabel } from "../listbox/listbox-section-label.js";
import type {
  ListboxItemDescriptionProps,
  ListboxItemIndicatorProps,
  ListboxItemInstance,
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
import { SelectContent } from "./select-content.js";
import { SelectHiddenSelect } from "./select-hidden-select.js";
import { SelectIcon } from "./select-icon.js";
import { SelectLabel } from "./select-label.js";
import { SelectListbox } from "./select-listbox.js";
import { SelectRoot } from "./select-root.js";
import { SelectTrigger } from "./select-trigger.js";
import { SelectValue } from "./select-value.js";
import type {
  SelectArrowProps,
  SelectContentProps,
  SelectDescriptionProps,
  SelectErrorMessageProps,
  SelectHiddenSelectProps,
  SelectIconProps,
  SelectInstance,
  SelectItemData,
  SelectItemDescriptionProps,
  SelectItemIndicatorProps,
  SelectItemLabelProps,
  SelectItemProps,
  SelectLabelProps,
  SelectListboxProps,
  SelectRootProps,
  SelectSectionData,
  SelectSectionLabelProps,
  SelectSectionProps,
  SelectTriggerProps,
  SelectValueProps,
  UseSelectOptions,
} from "./types.js";
import { useSelect } from "./use-select.js";

/**
 * Creates a Select state coordinator instance with pre-bound compound element helpers (Tier 2).
 */
export function createSelect<Option = unknown, OptGroup = unknown>(
  options: UseSelectOptions<Option, OptGroup> = {},
): SelectInstance<Option> {
  const instance = useSelect<Option, OptGroup>(options);

  const createItem = (itemOptions: UseListboxItemOptions): ListboxItemInstance => {
    const itemInstance = useListboxItem(instance.listbox, itemOptions);

    const Root = <T extends keyof SeidrElementTagNameMap = "li">(
      props: Omit<SelectItemProps<T>, "instance" | "value"> = {} as Omit<SelectItemProps<T>, "instance" | "value">,
      children?: SeidrChild,
    ) =>
      ListboxItem(
        {
          instance: itemInstance,
          value: itemOptions.value,
          dataComponent: DATA_COMPONENT_SELECT,
          ...props,
        } as ListboxItemProps<T>,
        children,
      );

    const Label = <T extends keyof SeidrElementTagNameMap = "div">(
      props: Omit<SelectItemLabelProps<T>, "instance"> = {} as Omit<SelectItemLabelProps<T>, "instance">,
      children?: SeidrChild,
    ) =>
      ListboxItemLabel(
        { instance: itemInstance, dataComponent: DATA_COMPONENT_SELECT, ...props } as ListboxItemLabelProps<T>,
        children,
      );

    const Description = <T extends keyof SeidrElementTagNameMap = "div">(
      props: Omit<SelectItemDescriptionProps<T>, "instance"> = {} as Omit<SelectItemDescriptionProps<T>, "instance">,
      children?: SeidrChild,
    ) =>
      ListboxItemDescription(
        { instance: itemInstance, dataComponent: DATA_COMPONENT_SELECT, ...props } as ListboxItemDescriptionProps<T>,
        children,
      );

    const Indicator = <T extends keyof SeidrElementTagNameMap = "div">(
      props: Omit<SelectItemIndicatorProps<T>, "instance"> = {} as Omit<SelectItemIndicatorProps<T>, "instance">,
      children?: SeidrChild,
    ) =>
      ListboxItemIndicator(
        { instance: itemInstance, dataComponent: DATA_COMPONENT_SELECT, ...props } as ListboxItemIndicatorProps<T>,
        children,
      );

    return {
      ...itemInstance,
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
    props: Omit<SelectRootProps<T>, "instance"> = {} as Omit<SelectRootProps<T>, "instance">,
    children?: SeidrChild,
  ) => SelectRoot({ instance, ...props } as SelectRootProps<T>, children);

  const Label = <T extends keyof SeidrElementTagNameMap = "span">(
    props: Omit<SelectLabelProps<T>, "instance"> = {} as Omit<SelectLabelProps<T>, "instance">,
    children?: SeidrChild,
  ) => SelectLabel({ instance, ...props } as SelectLabelProps<T>, children);

  const Trigger = <T extends keyof SeidrElementTagNameMap = "button">(
    props: Omit<SelectTriggerProps<T>, "instance"> = {} as Omit<SelectTriggerProps<T>, "instance">,
    children?: SeidrChild,
  ) => SelectTrigger({ instance, ...props } as SelectTriggerProps<T>, children);

  const Value = <T extends keyof SeidrElementTagNameMap = "span">(
    props: Omit<SelectValueProps<T>, "instance"> = {} as Omit<SelectValueProps<T>, "instance">,
    children?: SeidrChild,
  ) => SelectValue({ instance, ...props } as SelectValueProps<T>, children);

  const Icon = <T extends keyof SeidrElementTagNameMap = "span">(
    props: Omit<SelectIconProps<T>, "instance"> = {} as Omit<SelectIconProps<T>, "instance">,
    children?: SeidrChild,
  ) => SelectIcon({ instance, ...props } as SelectIconProps<T>, children);

  const PortalHelper = createOverlayPortal({
    defaultTarget: options.portalTarget,
    name: "SelectPortal",
  });

  const Content = <T extends keyof SeidrElementTagNameMap = "div">(
    props: Omit<SelectContentProps<T>, "instance"> = {} as Omit<SelectContentProps<T>, "instance">,
    children?: SeidrChild,
  ) => SelectContent({ instance, ...props } as SelectContentProps<T>, children);

  const Listbox = <T extends keyof SeidrElementTagNameMap = "ul">(
    props: Omit<SelectListboxProps<T>, "instance"> = {} as Omit<SelectListboxProps<T>, "instance">,
    children?: SeidrChild,
  ) => SelectListbox({ instance, ...props } as SelectListboxProps<T>, children);

  const Item = <T extends keyof SeidrElementTagNameMap = "li">(
    props: Omit<SelectItemProps<T>, "instance"> & { value: string },
    children?: SeidrChild,
  ) => {
    const itemInstance = useListboxItem(instance.listbox, {
      value: props.value,
      disabled: props.disabled,
      textValue: props.textValue,
      id: isStr(props.id) ? props.id : undefined,
    });
    return ListboxItem(
      { instance: itemInstance, dataComponent: DATA_COMPONENT_SELECT, ...props } as ListboxItemProps<T>,
      children,
    );
  };

  const Section = <T extends keyof SeidrElementTagNameMap = "div">(
    props: SelectSectionProps<T> = {} as SelectSectionProps<T>,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] =>
    ListboxSection<T>({ dataComponent: DATA_COMPONENT_SELECT, ...props } as ListboxSectionProps<T>, children);

  const SectionLabel = <T extends keyof SeidrElementTagNameMap = "span">(
    props: SelectSectionLabelProps<T> = {} as SelectSectionLabelProps<T>,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] =>
    ListboxSectionLabel<T>({ dataComponent: DATA_COMPONENT_SELECT, ...props } as ListboxSectionLabelProps<T>, children);

  const HiddenSelect = (props: Omit<SelectHiddenSelectProps, "instance"> = {}) =>
    SelectHiddenSelect({ instance, dataComponent: DATA_COMPONENT_SELECT, ...props } as SelectHiddenSelectProps);

  const Arrow = <T extends keyof SeidrElementTagNameMap = "div">(
    props: SelectArrowProps<T> = {} as SelectArrowProps<T>,
  ): SeidrElementTagNameMap[T] =>
    PopperArrow<T>({
      instance: instance.popper,
      dataComponent: DATA_COMPONENT_SELECT,
      ...props,
    } as PopperArrowProps<T>);

  const Description = <T extends keyof SeidrElementTagNameMap = "div">(
    props: SelectDescriptionProps<T> = {} as SelectDescriptionProps<T>,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] =>
    FormControlDescription<T>(
      {
        instance: instance.formControl,
        dataComponent: DATA_COMPONENT_SELECT,
        ...props,
      } as FormControlDescriptionProps<T>,
      children,
    );

  const ErrorMessage = <T extends keyof SeidrElementTagNameMap = "div">(
    props: SelectErrorMessageProps<T> = {} as SelectErrorMessageProps<T>,
    children?: SeidrChild,
  ): DerivedValue<SeidrElementTagNameMap[T] | null> =>
    FormControlErrorMessage<T>(
      {
        instance: instance.formControl,
        dataComponent: DATA_COMPONENT_SELECT,
        ...props,
      } as FormControlErrorMessageProps<T>,
      children,
    );

  const ListHelper = createCollectionListHelper<
    SelectItemData<Option>,
    SelectSectionData<Option>,
    ListboxItemInstance,
    Omit<SelectItemProps, "instance" | "value">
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
    Trigger,
    Value,
    Icon,
    Portal: PortalHelper,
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
