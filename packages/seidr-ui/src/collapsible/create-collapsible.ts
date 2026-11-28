import type { DerivedValue, SeidrChild, SeidrElementTagNameMap } from "@fimbul-works/seidr";
import { CollapsibleContent, type CollapsibleContentProps } from "./collapsible-content.js";
import { CollapsibleRoot, type CollapsibleRootProps } from "./collapsible-root.js";
import { CollapsibleTrigger, type CollapsibleTriggerProps } from "./collapsible-trigger.js";
import type { UseCollapsibleOptions, UseCollapsibleResult } from "./types.js";
import { useCollapsible } from "./use-collapsible.js";

export interface CollapsibleInstance extends UseCollapsibleResult {
  /**
   * Pre-bound Collapsible.Root container.
   */
  Root: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: CollapsibleRootProps<T>,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /**
   * Pre-bound Collapsible.Trigger element.
   */
  Trigger: <T extends keyof SeidrElementTagNameMap = "button">(
    props?: CollapsibleTriggerProps<T>,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /**
   * Pre-bound Collapsible.Content element.
   */
  Content: <T extends keyof SeidrElementTagNameMap = "div">(
    props?: CollapsibleContentProps<T>,
    children?: SeidrChild,
  ) => DerivedValue<SeidrElementTagNameMap[T] | null>;
}

/**
 * Creates a collapsible state instance with pre-bound compound element helpers.
 */
export function createCollapsible(options: UseCollapsibleOptions = {}): CollapsibleInstance {
  const instance = useCollapsible(options);

  return {
    ...instance,
    Root: <T extends keyof SeidrElementTagNameMap = "div">(props?: CollapsibleRootProps<T>, children?: SeidrChild) =>
      CollapsibleRoot<T>({ instance, ...props } as CollapsibleRootProps<T>, children),
    Trigger: <T extends keyof SeidrElementTagNameMap = "button">(
      props?: CollapsibleTriggerProps<T>,
      children?: SeidrChild,
    ) => CollapsibleTrigger<T>({ instance, ...props } as CollapsibleTriggerProps<T>, children),
    Content: <T extends keyof SeidrElementTagNameMap = "div">(
      props?: CollapsibleContentProps<T>,
      children?: SeidrChild,
    ) => CollapsibleContent<T>({ instance, ...props } as CollapsibleContentProps<T>, children),
  };
}
