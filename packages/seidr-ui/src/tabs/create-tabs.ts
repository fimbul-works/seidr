import type { SeidrChild, SeidrElementTagNameMap } from "@fimbul-works/seidr";
import { TabsContent } from "./tabs-content.js";
import { TabsIndicator } from "./tabs-indicator.js";
import { TabsList } from "./tabs-list.js";
import { TabsRoot } from "./tabs-root.js";
import { TabsTrigger } from "./tabs-trigger.js";
import type {
  TabsContentProps,
  TabsIndicatorProps,
  TabsInstance,
  TabsListProps,
  TabsRootProps,
  TabsTriggerProps,
  UseTabsOptions,
} from "./types.js";
import { useTabs } from "./use-tabs.js";

/**
 * Creates a fine-grained coordinate instance for Tabs with pre-bound compound element helpers.
 */
export function createTabs(options: UseTabsOptions = {}): TabsInstance {
  const instance = useTabs(options);

  return {
    ...instance,
    Root: <T extends keyof SeidrElementTagNameMap = "div">(
      props: Omit<TabsRootProps<T>, "instance"> = {} as Omit<TabsRootProps<T>, "instance">,
      children?: SeidrChild,
    ) => TabsRoot({ instance, ...props } as TabsRootProps<T>, children),
    List: <T extends keyof SeidrElementTagNameMap = "div">(
      props: Omit<TabsListProps<T>, "instance"> = {} as Omit<TabsListProps<T>, "instance">,
      children?: SeidrChild,
    ) => TabsList({ instance, ...props } as TabsListProps<T>, children),
    Trigger: <T extends keyof SeidrElementTagNameMap = "button">(
      props: Omit<TabsTriggerProps<T>, "instance">,
      children?: SeidrChild,
    ) => TabsTrigger({ instance, ...props } as TabsTriggerProps<T>, children),
    Content: <T extends keyof SeidrElementTagNameMap = "div">(
      props: Omit<TabsContentProps<T>, "instance">,
      children?: SeidrChild,
    ) => TabsContent({ instance, ...props } as TabsContentProps<T>, children),
    Indicator: <T extends keyof SeidrElementTagNameMap = "div">(
      props: Omit<TabsIndicatorProps<T>, "instance"> = {} as Omit<TabsIndicatorProps<T>, "instance">,
      children?: SeidrChild,
    ) => TabsIndicator({ instance, ...props } as TabsIndicatorProps<T>, children),
  };
}
