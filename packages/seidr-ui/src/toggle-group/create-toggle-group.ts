import {
  createValue,
  isObservable,
  isValue,
  List,
  type ReactiveValue,
  type SeidrChild,
  type SeidrElementTagNameMap,
  unwrapValue,
} from "@fimbul-works/seidr";
import { combineReactive } from "../utils/reactive.js";
import { ToggleGroupItem } from "./toggle-group-item.js";
import { ToggleGroupRoot } from "./toggle-group-root.js";
import type {
  ToggleGroupInstance,
  ToggleGroupItemData,
  ToggleGroupItemProps,
  ToggleGroupListRenderOptions,
  ToggleGroupRootProps,
  UseToggleGroupOptions,
} from "./types.js";
import { useToggleGroup } from "./use-toggle-group.js";
import { isUndef } from "@fimbul-works/hvat";

/**
 * Creates a headless coordinator for a ToggleGroup (Tier 2).
 * Returns pre-bound subcomponents (Root, Item, List) and reactive observables.
 */
export function createToggleGroup(options: UseToggleGroupOptions = {}): ToggleGroupInstance {
  const instance = useToggleGroup(options);

  const Root = <T extends keyof SeidrElementTagNameMap = "div">(
    props?: Omit<ToggleGroupRootProps<T>, "instance">,
    children?: SeidrChild,
  ) => ToggleGroupRoot({ instance, ...props } as ToggleGroupRootProps<T>, children);

  const Item = <T extends keyof SeidrElementTagNameMap = "button">(
    props: Omit<ToggleGroupItemProps<T>, "instance"> & { value: string },
    children?: SeidrChild,
  ) => ToggleGroupItem({ instance, ...props } as ToggleGroupItemProps<T>, children);

  const ListHelper = (
    itemsProp: ReactiveValue<ToggleGroupItemData[]>,
    listOptions: ToggleGroupListRenderOptions = {},
  ): SeidrChild => {
    const { renderItem, itemProps } = listOptions;

    if (isValue<ToggleGroupItemData[]>(itemsProp)) {
      return List<ToggleGroupItemData, string>(
        itemsProp,
        (item) => item.value,
        (itemVal) => {
          const initial = itemVal();
          const itemKey = initial.value;
          if (renderItem) {
            return renderItem(itemVal, itemKey, groupInstance);
          }

          const itemDisabled = combineReactive(
            [itemVal, initial.disabled, initial.props?.disabled, itemProps?.disabled],
            () => {
              const current = itemVal();
              return Boolean(unwrapValue(current.disabled ?? current.props?.disabled ?? itemProps?.disabled ?? false));
            },
          );

          const itemLabel = combineReactive([itemVal, initial.label], () => {
            const current = itemVal();
            return !isUndef(current.label) ? unwrapValue(current.label) : current.value;
          });

          const itemAriaLabel = combineReactive<string | null | undefined>(
            [itemVal, initial.ariaLabel, initial.props?.ariaLabel, itemProps?.ariaLabel],
            () => {
              const current = itemVal();
              const raw = current.ariaLabel ?? current.props?.ariaLabel ?? itemProps?.ariaLabel;
              return isObservable(raw) ? raw() : raw;
            },
          );

          return Item(
            {
              ...(itemProps ?? {}),
              ...(initial.props ?? {}),
              value: itemKey,
              disabled: itemDisabled,
              ariaLabel: itemAriaLabel,
            },
            itemLabel,
          );
        },
        "ToggleGroupItems",
      );
    }

    return itemsProp.map((descriptor) => {
      if (renderItem) {
        return renderItem(createValue(descriptor, { hydrate: false }), descriptor.value, groupInstance);
      }

      const mergedDisabled = descriptor.disabled ?? descriptor.props?.disabled ?? itemProps?.disabled;
      const mergedAriaLabel = descriptor.ariaLabel ?? descriptor.props?.ariaLabel ?? itemProps?.ariaLabel;

      return Item(
        {
          ...(itemProps ?? {}),
          ...(descriptor.props ?? {}),
          value: descriptor.value,
          ...(!isUndef(mergedDisabled) ? { disabled: mergedDisabled } : {}),
          ...(!isUndef(mergedAriaLabel) ? { ariaLabel: mergedAriaLabel } : {}),
        },
        descriptor.label ?? descriptor.value,
      );
    });
  };

  const groupInstance: ToggleGroupInstance = {
    ...instance,
    Root,
    Item,
    List: ListHelper,
  };

  return groupInstance;
}
