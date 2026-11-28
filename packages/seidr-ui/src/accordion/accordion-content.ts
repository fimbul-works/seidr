import {
  type DerivedValue,
  mergeStyleProps,
  type ReactiveStyleDeclaration,
  type ReactiveValue,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { CollapsibleContent, type CollapsibleContentProps } from "../collapsible/collapsible-content.js";
import type { CollapsibleAnimationOptions } from "../collapsible/types.js";
import { DATA_COMPONENT_ACCORDION, DATA_PART_CONTENT } from "../constants.js";
import type { AccordionItemInstance } from "./types.js";

export interface AccordionContentOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  /** The HTML tag name to render. @default "div" */
  as?: T;

  /** Explicit item coordinator instance. */
  instance?: AccordionItemInstance;

  /** Used to force mounting the content when more control is needed. */
  forceMount?: ReactiveValue<boolean>;

  /** Animation configuration using Flaedi, or false to disable JS tweening. */
  animation?: boolean | CollapsibleAnimationOptions;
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
): DerivedValue<SeidrElementTagNameMap[T] | null> {
  const { instance, style, animation, ...rest } = props;

  if (!instance) {
    throw new SeidrError("AccordionContent requires an instance coordinator");
  }

  const dynamicStyles = {
    "--seidr-accordion-content-height": "var(--seidr-collapsible-content-height)",
    "--seidr-accordion-content-width": "var(--seidr-collapsible-content-width)",
  } as ReactiveStyleDeclaration;

  return CollapsibleContent(
    {
      instance: instance.collapsibleInstance,
      role: "region",
      ariaLabelledBy: instance.triggerId,
      dataComponent: DATA_COMPONENT_ACCORDION,
      dataPart: DATA_PART_CONTENT,
      animation,
      style: mergeStyleProps(dynamicStyles, style),
      ...rest,
    } as CollapsibleContentProps<T>,
    children,
  );
}
