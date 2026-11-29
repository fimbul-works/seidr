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
  Show,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_MENUBAR } from "../constants.js";
import { combineReactive } from "../utils/reactive.js";
import { createMenubar } from "./create-menubar.js";
import type { MenubarMenuDescriptor, MenubarProps, MenubarRootProps } from "./types.js";

const toArrayObservable = <T>(items: ReactiveValue<T[]>): ObservableValue<T[]> =>
  isObservable<T[]>(items) ? items : createValue<T[]>(items, { hydrate: false, readOnly: true });

/**
 * All-in-One Tier 1 Menubar component.
 * Provides a declarative desktop-style application menubar with full WAI-ARIA roles,
 * roving tabindex focus, arrow key switching, and hover switching across sibling menus.
 */
export const Menubar = createComponent(
  <T extends keyof SeidrElementTagNameMap = "div">(
    props: MenubarProps<T> = {} as MenubarProps<T>,
  ): SeidrElementTagNameMap[T] => {
    const {
      as = "div" as T,
      id,
      dataComponent = DATA_COMPONENT_MENUBAR,
      value,
      defaultValue,
      onValueChange,
      loop = true,
      orientation = "horizontal",
      focusOnAlt = false,
      portal,
      portalTarget,
      portalProps,
      menus,
      rootProps = {} as Omit<MenubarRootProps<T>, "instance">,
      children,
      ...rest
    } = props;

    const shouldPortal =
      portal ?? Boolean(portalTarget ?? portalProps?.mount ?? portalProps?.target ?? portalProps?.portalTarget);

    const resolvedPortalTarget = portalTarget ?? portalProps?.mount ?? portalProps?.target ?? portalProps?.portalTarget;

    const menubar = createMenubar({
      id,
      dataComponent,
      value,
      defaultValue,
      onValueChange,
      loop,
      orientation,
      focusOnAlt,
      portal: shouldPortal,
      portalTarget: resolvedPortalTarget,
    });

    const renderedMenus: SeidrChild[] = [];

    if (!isUndef(menus)) {
      const menusObservable = toArrayObservable(menus);
      renderedMenus.push(
        List<MenubarMenuDescriptor, string>(
          menusObservable,
          (m) => (!isUndef(m.key) ? String(m.key) : m.value),
          (itemVal) => {
            const initial = itemVal();
            const reactiveDisabled = combineReactive(
              [itemVal, isObservable(initial.disabled) ? initial.disabled : undefined],
              () => Boolean(unwrapValue(itemVal().disabled)),
            );
            const reactiveTrigger = itemVal.as((d) => d.trigger);
            const hasItems = itemVal.as((d) => !isUndef(d.items));
            const reactiveItems = combineReactive(
              [itemVal, isObservable(initial.items) ? initial.items : undefined],
              () => {
                const currentItems = itemVal().items;
                return currentItems !== undefined ? unwrapValue(currentItems) : [];
              },
            );
            const reactiveChildren = itemVal.as((d) => d.children);

            const menuInst = menubar.createMenu(initial.value, {
              disabled: reactiveDisabled,
            });

            const contentEl = menuInst.Content(initial.contentProps, [
              Show(hasItems, () => menuInst.List(reactiveItems)),
              reactiveChildren,
            ]);

            const menuPortalProps = initial.portalProps ?? portalProps;
            const shouldPortalMenu =
              menuPortalProps?.portal ??
              (Boolean(menuPortalProps?.mount ?? menuPortalProps?.target ?? menuPortalProps?.portalTarget) ||
                shouldPortal);

            const renderedContent = shouldPortalMenu
              ? menuInst.Portal({ target: resolvedPortalTarget, ...menuPortalProps, portal: true }, contentEl)
              : contentEl;

            return menubar.Menu(
              {
                value: initial.value,
                ...(initial.menuProps ?? {}),
              },
              [
                menuInst.Trigger(
                  {
                    ...(initial.triggerProps ?? {}),
                  },
                  reactiveTrigger,
                ),
                renderedContent,
              ],
            );
          },
        ),
      );
    }

    const rootChildren: SeidrChild[] = [...renderedMenus];
    if (!isUndef(children) && children !== null) {
      rootChildren.push(children);
    }

    return menubar.Root<T>(
      {
        as,
        ...rootProps,
        ...rest,
      } as Omit<MenubarRootProps<T>, "instance">,
      rootChildren,
    );
  },
  "Menubar",
);
