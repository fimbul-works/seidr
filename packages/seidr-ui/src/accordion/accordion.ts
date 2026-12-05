import { isArr } from "@fimbul-works/hvat";
import {
  createComponent,
  isValue,
  List,
  type SeidrChild,
  type SeidrElementTagNameMap,
  unwrapValue,
} from "@fimbul-works/seidr";
import type { AccordionRootProps } from "./accordion-root.js";
import { createAccordion } from "./create-accordion.js";
import type { AccordionItemDescriptor, AccordionProps } from "./types.js";

/**
 * Unified all-in-one Accordion component.
 * Creates an accessible accordion with WAI-ARIA roving keyboard navigation,
 * single or multiple selection modes, and collapsible disclosure panels.
 */
export const Accordion = createComponent(
  <T extends keyof SeidrElementTagNameMap = "div">(
    props: AccordionProps<T> = {} as AccordionProps<T>,
  ): SeidrElementTagNameMap[T] => {
    const {
      as = "div" as T,
      className,
      items,
      rootProps = {},
      value,
      defaultValue,
      onChange,
      multiple,
      collapsible,
      shouldFocusWrap,
      id,
      ...rest
    } = props;

    const accordion = createAccordion({
      value,
      defaultValue,
      onChange,
      multiple,
      collapsible,
      shouldFocusWrap,
      id,
    });

    const itemElements: SeidrChild = isValue<AccordionItemDescriptor[]>(items)
      ? List(
          items,
          (item) => item.value,
          (itemVal) => {
            const initial = itemVal();
            const itemDisabled = itemVal.as((i) => Boolean(unwrapValue(i.disabled)));
            const itemInst = accordion.createItem({
              value: initial.value,
              disabled: itemDisabled,
              id: initial.id,
            });

            const triggerChild = isValue(initial.trigger) ? initial.trigger : itemVal.as((i) => unwrapValue(i.trigger));
            const contentChild = isValue(initial.content) ? initial.content : itemVal.as((i) => unwrapValue(i.content));

            const headerEl = itemInst.Header(
              { as: initial.headerAs ?? "h3", ...(initial.headerProps ?? {}) },
              itemInst.Trigger(initial.triggerProps, triggerChild),
            );

            const contentEl = itemInst.Content(initial.contentProps, contentChild);

            return itemInst.Root(initial.itemProps, [headerEl, contentEl]);
          },
        )
      : isArr(items)
        ? items.map((item) => accordion.Item<"div">({ ...item }))
        : [];

    return accordion.Root(
      {
        as,
        className,
        ...rootProps,
        ...rest,
      } as Omit<AccordionRootProps<T>, "instance">,
      itemElements,
    );
  },
  "Accordion",
);
