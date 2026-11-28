import type { SeidrChild, SeidrElementTagNameMap } from "@fimbul-works/seidr";
import { AccordionContent, type AccordionContentProps } from "./accordion-content.js";
import { AccordionHeader, type AccordionHeaderProps } from "./accordion-header.js";
import { AccordionItem, type AccordionItemProps } from "./accordion-item.js";
import { AccordionRoot, type AccordionRootProps } from "./accordion-root.js";
import { AccordionTrigger, type AccordionTriggerProps } from "./accordion-trigger.js";
import type {
  AccordionInstance,
  AccordionItemBoundHelpers,
  AccordionItemDescriptor,
  AccordionItemInstance,
  AccordionItemOptions,
  UseAccordionOptions,
} from "./types.js";
import { useAccordion } from "./use-accordion.js";
import { useAccordionItem } from "./use-accordion-item.js";

/**
 * Creates an Accordion state coordinator instance with pre-bound compound element helpers.
 */
export function createAccordion(options: UseAccordionOptions = {}): AccordionInstance {
  const { animation: defaultAnimation, ...accordionOptions } = options;
  const instance = useAccordion(accordionOptions);

  const createItem = (itemOptions: AccordionItemOptions): AccordionItemInstance & AccordionItemBoundHelpers => {
    const itemInstance = useAccordionItem(instance, itemOptions);

    const Root = <T extends keyof SeidrElementTagNameMap = "div">(
      props?: Omit<AccordionItemProps<T>, "instance">,
      children?: SeidrChild,
    ) => AccordionItem<T>({ instance: itemInstance, ...props } as AccordionItemProps<T>, children);

    const Header = <T extends keyof SeidrElementTagNameMap = "h3">(
      props?: Omit<AccordionHeaderProps<T>, "instance">,
      children?: SeidrChild,
    ) => AccordionHeader<T>({ instance: itemInstance, ...props } as AccordionHeaderProps<T>, children);

    const Trigger = <T extends keyof SeidrElementTagNameMap = "button">(
      props?: Omit<AccordionTriggerProps<T>, "instance">,
      children?: SeidrChild,
    ) => AccordionTrigger<T>({ instance: itemInstance, ...props } as AccordionTriggerProps<T>, children);

    const Content = <T extends keyof SeidrElementTagNameMap = "div">(
      props?: Omit<AccordionContentProps<T>, "instance">,
      children?: SeidrChild,
    ) =>
      AccordionContent<T>(
        { instance: itemInstance, animation: defaultAnimation, ...props } as AccordionContentProps<T>,
        children,
      );

    return {
      ...itemInstance,
      Root,
      Item: Root,
      Header,
      Trigger,
      Content,
    };
  };

  const Root = <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<AccordionRootProps<T>, "instance">,
    children?: SeidrChild,
  ) => AccordionRoot<T>({ instance, ...props } as AccordionRootProps<T>, children);

  const Item = <T extends keyof SeidrElementTagNameMap = "div">(
    optionsOrProps: AccordionItemDescriptor & Omit<AccordionItemProps<T>, "instance" | "forceMount" | "id">,
  ) => {
    const {
      value,
      disabled,
      forceMount,
      id,
      trigger,
      content,
      animation,
      headerAs = "h3",
      itemProps,
      headerProps,
      triggerProps,
      contentProps,
      ...rootProps
    } = optionsOrProps;

    const itemInst = createItem({ value, disabled, forceMount, id: id as string | undefined });

    const headerEl = itemInst.Header({ as: headerAs, ...(headerProps ?? {}) }, itemInst.Trigger(triggerProps, trigger));

    const contentEl = itemInst.Content(
      {
        animation: animation ?? defaultAnimation,
        ...(contentProps ?? {}),
      },
      content,
    );

    return itemInst.Root({ ...(itemProps ?? {}), ...rootProps } as Omit<AccordionItemProps<T>, "instance">, [
      headerEl,
      contentEl,
    ]);
  };

  return {
    ...instance,
    Root,
    Item,
    createItem,
  };
}
