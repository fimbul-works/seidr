import {
  mergeStyleProps,
  type ReactiveStyleDeclaration,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { CollapsibleContent, type CollapsibleContentProps } from "../collapsible/collapsible-content.js";
import { DATA_COMPONENT_ACCORDION, DATA_PART_CONTENT } from "../constants.js";
import type { AccordionItemInstance } from "./types.js";

export interface AccordionContentOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  /** The HTML tag name to render. @default "div" */
  as?: T;

  /** Explicit item coordinator instance. */
  instance?: AccordionItemInstance;
}

export type AccordionContentProps<T extends keyof SeidrElementTagNameMap = "div"> = AccordionContentOptions<T> &
  Omit<SeidrElementProps<T>, "forceMount">;

/**
 * Expandable region containing the content of an accordion item.
 * Supports smooth CSS height transitions and keyframe animations via CSS variables.
 */
export function AccordionContent<T extends keyof SeidrElementTagNameMap = "div">(
  props: AccordionContentProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const { instance, style, ...rest } = props;

  if (!instance) {
    throw new SeidrError("AccordionContent requires an instance coordinator");
  }

  const dynamicStyles: ReactiveStyleDeclaration = {
    "--seidr-accordion-content-height": "var(--seidr-collapsible-content-height)",
    "--seidr-accordion-content-width": "var(--seidr-collapsible-content-width)",
  };

  return CollapsibleContent(
    {
      instance: instance.collapsibleInstance,
      role: "region",
      ariaLabelledBy: instance.triggerId,
      dataComponent: DATA_COMPONENT_ACCORDION,
      dataPart: DATA_PART_CONTENT,
      style: mergeStyleProps(dynamicStyles, style),
      ...rest,
    } as CollapsibleContentProps<T>,
    children,
  );
}
