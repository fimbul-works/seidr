import { isStr } from "@fimbul-works/hvat";
import type { SeidrChild, SeidrElementTagNameMap } from "@fimbul-works/seidr";
import { createCollectionListHelper } from "../utils/collection.js";
import { ListboxItem } from "./listbox-item.js";
import { ListboxItemDescription } from "./listbox-item-description.js";
import { ListboxItemIndicator } from "./listbox-item-indicator.js";
import { ListboxItemLabel } from "./listbox-item-label.js";
import { ListboxRoot } from "./listbox-root.js";
import { ListboxSection } from "./listbox-section.js";
import { ListboxSectionLabel } from "./listbox-section-label.js";
import type {
  ListboxInstance,
  ListboxItemData,
  ListboxItemDescriptionProps,
  ListboxItemIndicatorProps,
  ListboxItemInstance,
  ListboxItemLabelProps,
  ListboxItemProps,
  ListboxRootProps,
  ListboxSectionData,
  ListboxSectionLabelProps,
  ListboxSectionProps,
  UseListboxItemOptions,
  UseListboxOptions,
} from "./types.js";
import { useListbox } from "./use-listbox.js";
import { useListboxItem } from "./use-listbox-item.js";

/**
 * Creates a Listbox state coordinator instance with pre-bound compound element helpers (Tier 2).
 */
export function createListbox(options: UseListboxOptions = {}): ListboxInstance {
  const instance = useListbox(options);

  const createItem = (itemOptions: UseListboxItemOptions): ListboxItemInstance => {
    const itemInstance = useListboxItem(instance, itemOptions);

    const Root = <T extends keyof SeidrElementTagNameMap = "li">(
      props: Omit<ListboxItemProps<T>, "instance" | "value"> = {} as Omit<ListboxItemProps<T>, "instance" | "value">,
      children?: SeidrChild,
    ) => ListboxItem({ instance: itemInstance, value: itemOptions.value, ...props } as ListboxItemProps<T>, children);

    const Label = <T extends keyof SeidrElementTagNameMap = "div">(
      props: Omit<ListboxItemLabelProps<T>, "instance"> = {} as Omit<ListboxItemLabelProps<T>, "instance">,
      children?: SeidrChild,
    ) => ListboxItemLabel({ instance: itemInstance, ...props } as ListboxItemLabelProps<T>, children);

    const Description = <T extends keyof SeidrElementTagNameMap = "div">(
      props: Omit<ListboxItemDescriptionProps<T>, "instance"> = {} as Omit<ListboxItemDescriptionProps<T>, "instance">,
      children?: SeidrChild,
    ) => ListboxItemDescription({ instance: itemInstance, ...props } as ListboxItemDescriptionProps<T>, children);

    const Indicator = <T extends keyof SeidrElementTagNameMap = "div">(
      props: Omit<ListboxItemIndicatorProps<T>, "instance"> = {} as Omit<ListboxItemIndicatorProps<T>, "instance">,
      children?: SeidrChild,
    ) => ListboxItemIndicator({ instance: itemInstance, ...props } as ListboxItemIndicatorProps<T>, children);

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

  const Root = <T extends keyof SeidrElementTagNameMap = "ul">(
    props: Omit<ListboxRootProps<T>, "instance"> = {} as Omit<ListboxRootProps<T>, "instance">,
    children?: SeidrChild,
  ) => ListboxRoot({ instance, ...props } as ListboxRootProps<T>, children);

  const Item = <T extends keyof SeidrElementTagNameMap = "li">(
    props: Omit<ListboxItemProps<T>, "instance"> & { value: string },
    children?: SeidrChild,
  ) => {
    const itemInstance = useListboxItem(instance, {
      value: props.value,
      disabled: props.disabled,
      textValue: props.textValue,
      id: isStr(props.id) ? props.id : undefined,
    });
    return ListboxItem({ instance: itemInstance, ...props } as ListboxItemProps<T>, children);
  };

  const Section = <T extends keyof SeidrElementTagNameMap = "div">(
    props: ListboxSectionProps<T> = {} as ListboxSectionProps<T>,
    children?: SeidrChild,
  ) => ListboxSection(props, children);

  const SectionLabel = <T extends keyof SeidrElementTagNameMap = "span">(
    props: ListboxSectionLabelProps<T> = {} as ListboxSectionLabelProps<T>,
    children?: SeidrChild,
  ) => ListboxSectionLabel(props, children);

  const ListHelper = createCollectionListHelper<
    ListboxItemData,
    ListboxSectionData,
    ListboxItemInstance,
    Omit<ListboxItemProps, "instance" | "value">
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
    Item,
    Section,
    SectionLabel,
    List: ListHelper,
  };
}
