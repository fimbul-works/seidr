import { isArr } from "@fimbul-works/hvat";
import {
  createComponent,
  isValue,
  List,
  type SeidrChild,
  type SeidrElementTagNameMap,
  unwrapValue,
} from "@fimbul-works/seidr";
import { combineReactive } from "../utils/reactive.js";
import { createTabs } from "./create-tabs.js";
import type { TabsItemDescriptor, TabsProps, TabsRootProps } from "./types.js";

/**
 * Unified all-in-one Tabs component.
 * Creates an accessible tabbed interface with full WAI-ARIA compliance in one call.
 */
export const Tabs = createComponent(
  <TRoot extends keyof SeidrElementTagNameMap = "div">(props: TabsProps<TRoot> = {}) => {
    const {
      id,
      value,
      defaultValue,
      onChange,
      orientation = "horizontal",
      activationMode = "automatic",
      disabled,
      shouldFocusWrap = true,
      as = "div" as TRoot,
      items,
      rootProps = {},
      listProps = {},
      indicator = false,
      children,
    } = props;

    const tabs = createTabs({
      id,
      value,
      defaultValue,
      onChange,
      orientation,
      activationMode,
      disabled,
      shouldFocusWrap,
    });

    const indicatorElement = indicator ? tabs.Indicator(typeof indicator === "object" ? indicator : {}) : null;

    if (isValue<TabsItemDescriptor[]>(items)) {
      const triggerElements = List(
        items,
        (item) => item.value,
        (itemVal) => {
          const initial = itemVal();
          const itemDisabled = combineReactive([itemVal, initial.disabled], () =>
            Boolean(unwrapValue(itemVal().disabled)),
          );
          const itemTrigger = combineReactive([itemVal, initial.trigger], () => unwrapValue(itemVal().trigger));

          return tabs.Trigger(
            {
              value: initial.value,
              disabled: itemDisabled,
              ...(initial.triggerProps ?? {}),
            },
            itemTrigger,
          );
        },
        "TabsTriggers",
      );

      const contentElements = List(
        items,
        (item) => item.value,
        (itemVal) => {
          const initial = itemVal();
          const itemContent = combineReactive([itemVal, initial.content], () => unwrapValue(itemVal().content));

          return tabs.Content(
            {
              value: initial.value,
              ...(initial.contentProps ?? {}),
            },
            itemContent,
          );
        },
        "TabsContents",
      );

      return tabs.Root({ as, ...rootProps } as Omit<TabsRootProps<TRoot>, "instance">, [
        tabs.List(listProps, [triggerElements, indicatorElement]),
        contentElements,
        children,
      ]);
    }

    if (isArr(items) && items.length > 0) {
      const triggerElements: SeidrChild[] = items.map((item) =>
        tabs.Trigger(
          {
            value: item.value,
            disabled: item.disabled,
            ...(item.triggerProps ?? {}),
          },
          item.trigger,
        ),
      );

      const contentElements: SeidrChild[] = items.map((item) =>
        tabs.Content(
          {
            value: item.value,
            ...(item.contentProps ?? {}),
          },
          item.content,
        ),
      );

      return tabs.Root({ as, ...rootProps } as Omit<TabsRootProps<TRoot>, "instance">, [
        tabs.List(listProps, [...triggerElements, indicatorElement]),
        ...contentElements,
        children,
      ]);
    }

    return tabs.Root({ as, ...rootProps } as Omit<TabsRootProps<TRoot>, "instance">, children);
  },
  "Tabs",
);
