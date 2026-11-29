import { isUndef } from "@fimbul-works/hvat";
import {
  createComponent,
  createValue,
  isObservable,
  List,
  type ObservableValue,
  type ReactiveValue,
  type SeidrChild,
  type SeidrElementTagNameMap,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_NAVIGATION_MENU } from "../constants.js";
import { combineReactive } from "../utils/reactive.js";
import { createNavigationMenu } from "./create-navigation-menu.js";
import type { NavigationMenuItemDescriptor, NavigationMenuProps, NavigationMenuRootProps } from "./types.js";

const toArrayObservable = <T>(items: ReactiveValue<T[]>): ObservableValue<T[]> =>
  isObservable<T[]>(items) ? items : createValue<T[]>(items, { hydrate: false, readOnly: true });

/**
 * All-in-One Tier 1 NavigationMenu component.
 * Provides a declarative, responsive website navigation bar with delay durations,
 * hover grace periods, roving tabindex focus, and support for both dropdown menus and direct links.
 */
export const NavigationMenu = createComponent(
  <T extends keyof SeidrElementTagNameMap = "nav">(
    props: NavigationMenuProps<T> = {} as NavigationMenuProps<T>,
  ): SeidrElementTagNameMap[T] => {
    const {
      as = "nav" as T,
      id,
      dataComponent = DATA_COMPONENT_NAVIGATION_MENU,
      value,
      defaultValue,
      onValueChange,
      delayDuration = 200,
      skipDelayDuration = 300,
      loop = true,
      orientation = "horizontal",
      portal,
      portalTarget,
      items,
      rootProps,
      listProps,
      children,
      ...restProps
    } = props;

    const navMenu = createNavigationMenu({
      id,
      dataComponent,
      value,
      defaultValue,
      onValueChange,
      delayDuration,
      skipDelayDuration,
      loop,
      orientation,
      portal,
      portalTarget,
    });

    const itemKeyMap = new WeakMap<object, string>();
    let itemKeyCounter = 0;

    const getItemKey = (item: NavigationMenuItemDescriptor): string => {
      if (!isUndef(item.key)) {
        return String(item.key);
      }
      if (!isUndef(item.value)) {
        return `val:${item.value}`;
      }
      if (!isUndef(item.href)) {
        return `href:${item.href}`;
      }
      let key = itemKeyMap.get(item);
      if (key === undefined) {
        key = `nav-item-${++itemKeyCounter}`;
        itemKeyMap.set(item, key);
      }
      return key;
    };

    const renderedItems: SeidrChild[] = [];

    if (items !== undefined) {
      const itemsObservable = toArrayObservable(items);
      renderedItems.push(
        List<NavigationMenuItemDescriptor, string>(itemsObservable, getItemKey, (itemVal, key) => {
          const initialDesc = itemVal();
          const itemKey = initialDesc.value ?? initialDesc.href ?? String(key);

          const reactiveDisabled = combineReactive(
            [itemVal, isObservable(initialDesc.disabled) ? initialDesc.disabled : undefined],
            () => Boolean(unwrapValue(itemVal().disabled)),
          );
          const reactiveTrigger = itemVal.as((d) => d.trigger);

          if (!isUndef(initialDesc.href)) {
            const reactiveHref = itemVal.as((d) => d.href);
            const reactiveTarget = itemVal.as((d) => d.target);
            const reactiveRel = itemVal.as((d) => d.rel);

            return navMenu.Menu(
              {
                value: itemKey,
                ...(initialDesc.menuProps ?? {}),
              },
              [
                navMenu.Link(
                  {
                    value: itemKey,
                    href: reactiveHref,
                    target: reactiveTarget,
                    rel: reactiveRel,
                    disabled: reactiveDisabled,
                    ...(initialDesc.linkProps ?? {}),
                  },
                  reactiveTrigger,
                ),
              ],
            );
          }

          const menuInst = navMenu.createMenu(itemKey, { disabled: reactiveDisabled });
          const hasSubItems = !isUndef(initialDesc.items);
          const reactiveSubItems = hasSubItems
            ? combineReactive([itemVal, isObservable(initialDesc.items) ? initialDesc.items : undefined], () => {
                const d = itemVal();
                return d.items !== undefined ? unwrapValue(d.items) : [];
              })
            : undefined;
          const reactiveChildren = itemVal.as((d) => d.children);

          const contentEl = menuInst.Content(initialDesc.contentProps, [
            reactiveSubItems !== undefined ? menuInst.List(reactiveSubItems) : null,
            reactiveChildren,
          ]);
          const renderedContent =
            portal || portalTarget ? menuInst.Portal({ target: portalTarget, portal: true }, contentEl) : contentEl;

          return navMenu.Menu(
            {
              value: itemKey,
              ...(initialDesc.menuProps ?? {}),
            },
            [
              menuInst.Trigger(
                {
                  disabled: reactiveDisabled,
                  ...(initialDesc.triggerProps ?? {}),
                },
                reactiveTrigger,
              ),
              renderedContent,
            ],
          );
        }),
      );
    }

    const rootChildren: SeidrChild[] = [navMenu.List(listProps ?? {}, renderedItems)];
    if (!isUndef(children)) {
      rootChildren.push(children);
    }

    return navMenu.Root<T>(
      {
        as,
        ...restProps,
        ...rootProps,
      } as Omit<NavigationMenuRootProps<T>, "instance">,
      rootChildren,
    );
  },
  "NavigationMenu",
);
