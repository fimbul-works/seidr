import { isStr } from "@fimbul-works/hvat";
import type { DerivedValue, SeidrChild, SeidrElementTagNameMap } from "@fimbul-works/seidr";
import { ComboboxContent } from "../combobox/combobox-content.js";
import { ComboboxControl } from "../combobox/combobox-control.js";
import { ComboboxHiddenSelect } from "../combobox/combobox-hidden-select.js";
import { ComboboxIcon } from "../combobox/combobox-icon.js";
import { ComboboxInput } from "../combobox/combobox-input.js";
import { ComboboxLabel } from "../combobox/combobox-label.js";
import { ComboboxListbox } from "../combobox/combobox-listbox.js";
import { ComboboxRoot } from "../combobox/combobox-root.js";
import { ComboboxTrigger } from "../combobox/combobox-trigger.js";
import { DATA_COMPONENT_SEARCH } from "../constants.js";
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
import { SearchIndicator } from "./search-indicator.js";
import { SearchNoResult } from "./search-no-result.js";
import type {
  SearchArrowProps,
  SearchContentProps,
  SearchControlProps,
  SearchDescriptionProps,
  SearchErrorMessageProps,
  SearchHiddenSelectProps,
  SearchIconProps,
  SearchIndicatorProps,
  SearchInputProps,
  SearchInstance,
  SearchItemData,
  SearchItemDescriptionProps,
  SearchItemIndicatorProps,
  SearchItemInstance,
  SearchItemLabelProps,
  SearchItemProps,
  SearchLabelProps,
  SearchListboxProps,
  SearchNoResultProps,
  SearchRootProps,
  SearchSectionData,
  SearchSectionLabelProps,
  SearchSectionProps,
  SearchTriggerProps,
  UseSearchOptions,
} from "./types.js";
import { useSearch } from "./use-search.js";

/**
 * Creates a headless Search state coordinator with pre-bound compound element helpers (Tier 2).
 */
export function createSearch<Option = unknown, OptGroup = unknown>(
  options: UseSearchOptions<Option, OptGroup>,
): SearchInstance<Option> {
  const instance = useSearch<Option, OptGroup>(options);

  const createItem = (itemOptions: UseListboxItemOptions): SearchItemInstance => {
    const itemResult = useListboxItem(instance.listbox, itemOptions);

    const Root = <T extends keyof SeidrElementTagNameMap = "li">(
      itemProps: Omit<SearchItemProps<T>, "instance" | "value"> = {} as Omit<SearchItemProps<T>, "instance" | "value">,
      children?: SeidrChild,
    ) =>
      ListboxItem(
        {
          instance: itemResult,
          listbox: instance.listbox,
          value: itemOptions.value,
          dataComponent: DATA_COMPONENT_SEARCH,
          ...itemProps,
        } as ListboxItemProps<T>,
        children,
      );

    const Label = <T extends keyof SeidrElementTagNameMap = "div">(
      labelProps: Omit<SearchItemLabelProps<T>, "instance"> = {} as Omit<SearchItemLabelProps<T>, "instance">,
      children?: SeidrChild,
    ) =>
      ListboxItemLabel(
        {
          instance: itemResult,
          dataComponent: DATA_COMPONENT_SEARCH,
          ...labelProps,
        } as ListboxItemLabelProps<T>,
        children,
      );

    const Description = <T extends keyof SeidrElementTagNameMap = "div">(
      descProps: Omit<SearchItemDescriptionProps<T>, "instance"> = {} as Omit<
        SearchItemDescriptionProps<T>,
        "instance"
      >,
      children?: SeidrChild,
    ) =>
      ListboxItemDescription(
        {
          instance: itemResult,
          dataComponent: DATA_COMPONENT_SEARCH,
          ...descProps,
        } as ListboxItemDescriptionProps<T>,
        children,
      );

    const Indicator = <T extends keyof SeidrElementTagNameMap = "div">(
      indProps: Omit<SearchItemIndicatorProps<T>, "instance"> = {} as Omit<SearchItemIndicatorProps<T>, "instance">,
      children?: SeidrChild,
    ) =>
      ListboxItemIndicator(
        {
          instance: itemResult,
          dataComponent: DATA_COMPONENT_SEARCH,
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
    props: Omit<SearchRootProps<T>, "instance"> = {} as Omit<SearchRootProps<T>, "instance">,
    children?: SeidrChild,
  ) => ComboboxRoot({ instance, dataComponent: DATA_COMPONENT_SEARCH, ...props } as SearchRootProps<T>, children);

  const Label = <T extends keyof SeidrElementTagNameMap = "label">(
    props: Omit<SearchLabelProps<T>, "instance"> = {} as Omit<SearchLabelProps<T>, "instance">,
    children?: SeidrChild,
  ) => ComboboxLabel({ instance, dataComponent: DATA_COMPONENT_SEARCH, ...props } as SearchLabelProps<T>, children);

  const Control = <T extends keyof SeidrElementTagNameMap = "div">(
    props: Omit<SearchControlProps<T>, "instance"> = {} as Omit<SearchControlProps<T>, "instance">,
    children?: SeidrChild,
  ) => ComboboxControl({ instance, dataComponent: DATA_COMPONENT_SEARCH, ...props } as SearchControlProps<T>, children);

  const Input = <T extends keyof SeidrElementTagNameMap = "input">(
    props: Omit<SearchInputProps<T>, "instance"> = {} as Omit<SearchInputProps<T>, "instance">,
  ) => ComboboxInput({ instance, dataComponent: DATA_COMPONENT_SEARCH, ...props } as SearchInputProps<T>);

  const Trigger = <T extends keyof SeidrElementTagNameMap = "button">(
    props: Omit<SearchTriggerProps<T>, "instance"> = {} as Omit<SearchTriggerProps<T>, "instance">,
    children?: SeidrChild,
  ) => ComboboxTrigger({ instance, dataComponent: DATA_COMPONENT_SEARCH, ...props } as SearchTriggerProps<T>, children);

  const Icon = <T extends keyof SeidrElementTagNameMap = "span">(
    props: Omit<SearchIconProps<T>, "instance"> = {} as Omit<SearchIconProps<T>, "instance">,
    children?: SeidrChild,
  ) => ComboboxIcon({ instance, dataComponent: DATA_COMPONENT_SEARCH, ...props } as SearchIconProps<T>, children);

  const Indicator = <T extends keyof SeidrElementTagNameMap = "span">(
    props: Omit<SearchIndicatorProps<T>, "instance"> = {} as Omit<SearchIndicatorProps<T>, "instance">,
    children?: SeidrChild,
  ) =>
    SearchIndicator({ instance, dataComponent: DATA_COMPONENT_SEARCH, ...props } as SearchIndicatorProps<T>, children);

  const NoResult = <T extends keyof SeidrElementTagNameMap = "div">(
    props: Omit<SearchNoResultProps<T>, "instance"> = {} as Omit<SearchNoResultProps<T>, "instance">,
    children?: SeidrChild,
  ) => SearchNoResult({ instance, dataComponent: DATA_COMPONENT_SEARCH, ...props } as SearchNoResultProps<T>, children);

  const Portal = createOverlayPortal({
    defaultTarget: instance.portalTarget,
    name: "SearchPortal",
  });

  const Content = <T extends keyof SeidrElementTagNameMap = "div">(
    props: Omit<SearchContentProps<T>, "instance"> = {} as Omit<SearchContentProps<T>, "instance">,
    children?: SeidrChild,
  ) => ComboboxContent({ instance, dataComponent: DATA_COMPONENT_SEARCH, ...props } as SearchContentProps<T>, children);

  const Listbox = <T extends keyof SeidrElementTagNameMap = "ul">(
    props: Omit<SearchListboxProps<T>, "instance"> = {} as Omit<SearchListboxProps<T>, "instance">,
    children?: SeidrChild,
  ) => ComboboxListbox({ instance, dataComponent: DATA_COMPONENT_SEARCH, ...props } as SearchListboxProps<T>, children);

  const Item = <T extends keyof SeidrElementTagNameMap = "li">(
    props: Omit<SearchItemProps<T>, "instance"> & { value: string },
    children?: SeidrChild,
  ) => {
    const itemInstance = useListboxItem(instance.listbox, {
      value: props.value,
      disabled: props.disabled,
      textValue: props.textValue,
      id: isStr(props.id) ? props.id : undefined,
    });
    return ListboxItem(
      { instance: itemInstance, dataComponent: DATA_COMPONENT_SEARCH, ...props } as ListboxItemProps<T>,
      children,
    );
  };

  const Section = <T extends keyof SeidrElementTagNameMap = "div">(
    props: SearchSectionProps<T> = {} as SearchSectionProps<T>,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] =>
    ListboxSection<T>({ dataComponent: DATA_COMPONENT_SEARCH, ...props } as ListboxSectionProps<T>, children);

  const SectionLabel = <T extends keyof SeidrElementTagNameMap = "span">(
    props: SearchSectionLabelProps<T> = {} as SearchSectionLabelProps<T>,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] =>
    ListboxSectionLabel<T>({ dataComponent: DATA_COMPONENT_SEARCH, ...props } as ListboxSectionLabelProps<T>, children);

  const HiddenSelect = (props: Omit<SearchHiddenSelectProps, "instance"> = {}) =>
    ComboboxHiddenSelect({
      instance,
      dataComponent: DATA_COMPONENT_SEARCH,
      ...props,
    } as SearchHiddenSelectProps);

  const Arrow = <T extends keyof SeidrElementTagNameMap = "div">(
    props: Omit<SearchArrowProps<T>, "instance"> = {} as Omit<SearchArrowProps<T>, "instance">,
  ): SeidrElementTagNameMap[T] =>
    PopperArrow<T>({
      instance: instance.popper,
      dataComponent: DATA_COMPONENT_SEARCH,
      ...props,
    } as PopperArrowProps<T>);

  const Description = <T extends keyof SeidrElementTagNameMap = "div">(
    props: Omit<SearchDescriptionProps<T>, "instance"> = {} as Omit<SearchDescriptionProps<T>, "instance">,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] =>
    FormControlDescription<T>(
      {
        instance: instance.formControl,
        dataComponent: DATA_COMPONENT_SEARCH,
        ...props,
      } as FormControlDescriptionProps<T>,
      children,
    );

  const ErrorMessage = <T extends keyof SeidrElementTagNameMap = "div">(
    props: Omit<SearchErrorMessageProps<T>, "instance"> = {} as Omit<SearchErrorMessageProps<T>, "instance">,
    children?: SeidrChild,
  ): DerivedValue<SeidrElementTagNameMap[T] | null> =>
    FormControlErrorMessage<T>(
      {
        instance: instance.formControl,
        dataComponent: DATA_COMPONENT_SEARCH,
        ...props,
      } as FormControlErrorMessageProps<T>,
      children,
    );

  const ListHelper = createCollectionListHelper<
    SearchItemData<Option>,
    SearchSectionData<Option>,
    SearchItemInstance,
    Omit<SearchItemProps, "instance" | "value">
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
    Indicator,
    NoResult,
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
