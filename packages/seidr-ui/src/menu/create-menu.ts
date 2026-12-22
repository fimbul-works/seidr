import { isArr, isUndef } from "@fimbul-works/hvat";
import {
  createValue,
  type DerivedValue,
  isValue,
  List,
  mergeValues,
  type ReactiveValue,
  type SeidrChild,
  type SeidrElementTagNameMap,
  Show,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_MENU, DATA_PART_CONTENT, DATA_PART_SUB_CONTENT } from "../constants.js";
import { createOverlayPortal } from "../utils/portal.js";
import { combineReactive, mapReactive } from "../utils/reactive.js";
import { MenuArrow } from "./menu-arrow.js";
import { MenuCheckboxItem } from "./menu-checkbox-item.js";
import { MenuGroup } from "./menu-group.js";
import { MenuGroupLabel } from "./menu-group-label.js";
import { MenuIcon } from "./menu-icon.js";
import { MenuItem } from "./menu-item.js";
import { MenuItemDescription } from "./menu-item-description.js";
import { MenuItemIndicator } from "./menu-item-indicator.js";
import { MenuItemLabel } from "./menu-item-label.js";
import { type MenuPanelProps, renderMenuPanel } from "./menu-panel.js";
import { MenuRadioGroup } from "./menu-radio-group.js";
import { MenuRadioItem } from "./menu-radio-item.js";
import { MenuRoot } from "./menu-root.js";
import { MenuSeparator } from "./menu-separator.js";
import { MenuSub } from "./menu-sub.js";
import { MenuSubTrigger } from "./menu-sub-trigger.js";
import { MenuTrigger } from "./menu-trigger.js";
import type {
  MenuArrowProps,
  MenuCheckboxItemData,
  MenuCheckboxItemProps,
  MenuContentProps,
  MenuGroupData,
  MenuGroupLabelProps,
  MenuGroupProps,
  MenuIconProps,
  MenuInstance,
  MenuItemData,
  MenuItemDescriptionProps,
  MenuItemDescriptor,
  MenuItemIndicatorProps,
  MenuItemLabelProps,
  MenuItemProps,
  MenuListRenderOptions,
  MenuPortalProps,
  MenuRadioGroupData,
  MenuRadioGroupInstance,
  MenuRadioGroupProps,
  MenuRadioItemDescriptor,
  MenuRadioItemProps,
  MenuRootProps,
  MenuSeparatorProps,
  MenuSubContentProps,
  MenuSubMenuData,
  MenuSubProps,
  MenuSubTriggerProps,
  MenuTriggerProps,
  UseMenuOptions,
  UseMenuRadioGroupOptions,
} from "./types.js";
import { useMenu, useMenuRadioGroup } from "./use-menu.js";

/**
 * Creates a headless coordinator for a Menu (Tier 2).
 * Returns pre-bound element helpers and reactive observables.
 */
export function createMenu(options: UseMenuOptions = {}): MenuInstance {
  const { dataComponent = DATA_COMPONENT_MENU, ...menuOptions } = options;
  const instance = useMenu(menuOptions);

  const objectKeyMap = new WeakMap<object, string>();
  let objectKeyCounter = 0;

  const getStableObjectKey = (obj: object): string => {
    let key = objectKeyMap.get(obj);
    if (isUndef(key)) {
      key = `obj-${++objectKeyCounter}`;
      objectKeyMap.set(obj, key);
    }
    return key;
  };

  const getDescriptorKey = (item: MenuItemDescriptor): string => {
    if (!isUndef(item.key)) {
      return String(item.key);
    }
    if ("id" in item && !isUndef(item.id)) {
      return String(item.id);
    }
    if (isUndef(item.type) || item.type === "item") {
      return `item:${(item as MenuItemData).value}`;
    }
    if (item.type === "checkbox") {
      return `checkbox:${item.value}`;
    }
    if (item.type === "sub") {
      return `sub:${item.value}`;
    }
    return `${item.type}:${getStableObjectKey(item)}`;
  };

  const Root = <T extends keyof SeidrElementTagNameMap = "div">(
    props: Omit<MenuRootProps<T>, "instance"> = {} as Omit<MenuRootProps<T>, "instance">,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] => MenuRoot<T>({ dataComponent, ...props, instance } as MenuRootProps<T>, children);

  const Trigger = <T extends keyof SeidrElementTagNameMap = "button">(
    props: Omit<MenuTriggerProps<T>, "instance"> = {} as Omit<MenuTriggerProps<T>, "instance">,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] =>
    MenuTrigger<T>({ dataComponent, ...props, instance } as MenuTriggerProps<T>, children);

  const overlayPortal = createOverlayPortal({
    defaultTarget: instance.portalTarget,
    defaultPortal: options.portal ?? true,
    name: "MenuPortal",
  });

  const PortalHelper = (props: MenuPortalProps = {}, children?: SeidrChild): SeidrChild => {
    const {
      portalTarget: propPortalTarget,
      target,
      mount,
      portal,
      instance: propInst,
      subInstance,
      children: propChildren,
    } = props;
    const targetInst = subInstance ?? propInst ?? instance;
    return overlayPortal(
      {
        target: target ?? propPortalTarget ?? targetInst.portalTarget,
        mount,
        portal,
        children: propChildren,
      },
      children,
    );
  };

  const Content = <T extends keyof SeidrElementTagNameMap = "div">(
    props: Omit<MenuContentProps<T>, "instance"> = {} as Omit<MenuContentProps<T>, "instance">,
    children?: SeidrChild,
  ): DerivedValue<SeidrElementTagNameMap[T] | null> => {
    const { items, ...panelProps } = props;

    return renderMenuPanel<T>(
      {
        menu: instance,
        defaultDataComponent: dataComponent,
        dataPart: DATA_PART_CONTENT,
        isSub: false,
        renderChildren: !isUndef(items)
          ? () =>
              !isUndef(children) ? [ListHelper(items), ...(isArr(children) ? children : [children])] : ListHelper(items)
          : undefined,
      },
      panelProps as MenuPanelProps<T> & MenuContentProps<T>,
      children,
    );
  };

  const Item = <T extends keyof SeidrElementTagNameMap = "div">(
    props: Omit<MenuItemProps<T>, "instance"> = {} as Omit<MenuItemProps<T>, "instance">,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] => MenuItem<T>({ dataComponent, ...props, instance } as MenuItemProps<T>, children);

  const CheckboxItem = <T extends keyof SeidrElementTagNameMap = "div">(
    props: Omit<MenuCheckboxItemProps<T>, "instance"> = {} as Omit<MenuCheckboxItemProps<T>, "instance">,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] =>
    MenuCheckboxItem<T>({ dataComponent, ...props, instance } as MenuCheckboxItemProps<T>, children);

  const createRadioGroup = (radioOptions: UseMenuRadioGroupOptions = {}): MenuRadioGroupInstance => {
    const radioGroupInstance = useMenuRadioGroup(radioOptions);

    const RadioRoot = <T extends keyof SeidrElementTagNameMap = "div">(
      props: Omit<MenuRadioGroupProps<T>, "instance" | "radioGroupInstance"> = {} as Omit<
        MenuRadioGroupProps<T>,
        "instance" | "radioGroupInstance"
      >,
      children?: SeidrChild,
    ): SeidrElementTagNameMap[T] =>
      MenuRadioGroup<T>({ dataComponent, ...props, instance, radioGroupInstance } as MenuRadioGroupProps<T>, children);

    const RadioItemBound = <T extends keyof SeidrElementTagNameMap = "div">(
      props: Omit<MenuRadioItemProps<T>, "instance" | "radioGroupInstance">,
      children?: SeidrChild,
    ): SeidrElementTagNameMap[T] =>
      MenuRadioItem<T>({ dataComponent, ...props, instance, radioGroupInstance } as MenuRadioItemProps<T>, children);

    return {
      ...radioGroupInstance,
      Root: RadioRoot,
      Item: RadioItemBound,
      RadioItem: RadioItemBound,
    };
  };

  const createSub = (subOptions: Omit<UseMenuOptions, "parentMenu"> = {}): MenuInstance => {
    return createMenu({
      dataComponent,
      portal: options.portal,
      portalTarget: instance.portalTarget,
      ...subOptions,
      parentMenu: instance,
      placement: subOptions.placement ?? "right-start",
    });
  };

  const Sub = <T extends keyof SeidrElementTagNameMap = "div">(
    props: Omit<MenuSubProps<T>, "instance"> = {} as Omit<MenuSubProps<T>, "instance">,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] => MenuSub<T>({ dataComponent, ...props, instance } as MenuSubProps<T>, children);

  const SubTrigger = <T extends keyof SeidrElementTagNameMap = "div">(
    props: Omit<MenuSubTriggerProps<T>, "instance"> = {} as Omit<MenuSubTriggerProps<T>, "instance">,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] =>
    MenuSubTrigger<T>({ dataComponent, ...props, instance } as MenuSubTriggerProps<T>, children);

  const SubContent = <T extends keyof SeidrElementTagNameMap = "div">(
    props: Omit<MenuSubContentProps<T>, "instance"> = {} as Omit<MenuSubContentProps<T>, "instance">,
    children?: SeidrChild,
  ): DerivedValue<SeidrElementTagNameMap[T] | null> => {
    const { subInstance, ...panelProps } = props;

    return renderMenuPanel<T>(
      {
        menu: subInstance ?? instance,
        defaultDataComponent: dataComponent,
        dataPart: DATA_PART_SUB_CONTENT,
        isSub: true,
      },
      panelProps as MenuPanelProps<T> & MenuSubContentProps<T>,
      children,
    );
  };

  const Separator = <T extends keyof SeidrElementTagNameMap = "hr">(
    props: Omit<MenuSeparatorProps<T>, "instance"> = {} as Omit<MenuSeparatorProps<T>, "instance">,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] =>
    MenuSeparator<T>({ dataComponent, ...props, instance } as MenuSeparatorProps<T>, children);

  const Group = <T extends keyof SeidrElementTagNameMap = "div">(
    props: Omit<MenuGroupProps<T>, "instance"> = {} as Omit<MenuGroupProps<T>, "instance">,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] => MenuGroup<T>({ dataComponent, ...props, instance } as MenuGroupProps<T>, children);

  const GroupLabel = <T extends keyof SeidrElementTagNameMap = "span">(
    props: Omit<MenuGroupLabelProps<T>, "instance"> = {} as Omit<MenuGroupLabelProps<T>, "instance">,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] =>
    MenuGroupLabel<T>({ dataComponent, ...props, instance } as MenuGroupLabelProps<T>, children);

  const ItemLabel = <T extends keyof SeidrElementTagNameMap = "span">(
    props: Omit<MenuItemLabelProps<T>, "instance"> = {} as Omit<MenuItemLabelProps<T>, "instance">,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] =>
    MenuItemLabel<T>({ dataComponent, ...props, instance } as MenuItemLabelProps<T>, children);

  const ItemDescription = <T extends keyof SeidrElementTagNameMap = "span">(
    props: Omit<MenuItemDescriptionProps<T>, "instance"> = {} as Omit<MenuItemDescriptionProps<T>, "instance">,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] =>
    MenuItemDescription<T>({ dataComponent, ...props, instance } as MenuItemDescriptionProps<T>, children);

  const ItemIndicator = <T extends keyof SeidrElementTagNameMap = "span">(
    props: Omit<MenuItemIndicatorProps<T>, "instance"> = {} as Omit<MenuItemIndicatorProps<T>, "instance">,
    children?: SeidrChild,
  ): DerivedValue<SeidrElementTagNameMap[T] | null> =>
    MenuItemIndicator<T>({ dataComponent, ...props, instance } as MenuItemIndicatorProps<T>, children);

  const Icon = <T extends keyof SeidrElementTagNameMap = "span">(
    props: Omit<MenuIconProps<T>, "instance"> = {} as Omit<MenuIconProps<T>, "instance">,
    children?: SeidrChild,
  ): SeidrElementTagNameMap[T] => MenuIcon<T>({ dataComponent, ...props, instance } as MenuIconProps<T>, children);

  const Arrow = <T extends keyof SeidrElementTagNameMap = "div">(
    props: Omit<MenuArrowProps<T>, "instance"> = {} as Omit<MenuArrowProps<T>, "instance">,
  ): SeidrElementTagNameMap[T] => MenuArrow<T>({ dataComponent, ...props, instance } as MenuArrowProps<T>);

  const renderStaticDescriptor = (initialDesc: MenuItemDescriptor, listOptions: MenuListRenderOptions): SeidrChild => {
    const { itemProps } = listOptions;

    if (initialDesc.type === "separator") {
      return Separator({ id: initialDesc.id });
    }

    if (initialDesc.type === "group") {
      const groupDesc = initialDesc as MenuGroupData;
      return Group({ id: groupDesc.id }, [
        !isUndef(groupDesc.label) ? GroupLabel({}, groupDesc.label) : null,
        ListHelper(groupDesc.items, listOptions),
      ]);
    }

    if (initialDesc.type === "checkbox") {
      const cbDesc = initialDesc as MenuCheckboxItemData;
      const { children: descChildren, ...descProps } = cbDesc.props ?? {};
      const localChecked = isUndef(cbDesc.checked)
        ? createValue<boolean | "mixed">(cbDesc.defaultChecked ?? false, { hydrate: false })
        : undefined;
      const reactiveChecked: ReactiveValue<boolean | "mixed"> = localChecked ?? cbDesc.checked!;
      const reactiveTextValue = !isUndef(cbDesc.textValue) ? mapReactive(cbDesc.textValue, (v) => v) : undefined;

      return CheckboxItem(
        {
          value: cbDesc.value,
          checked: localChecked ? undefined : reactiveChecked,
          defaultChecked: cbDesc.defaultChecked,
          onChange: localChecked
            ? (next) => {
                localChecked(next);
                cbDesc.onChange?.(next);
              }
            : cbDesc.onChange,
          disabled: cbDesc.disabled,
          textValue: reactiveTextValue,
          closeOnSelect: cbDesc.closeOnSelect,
          onSelect: cbDesc.onSelect,
          ...descProps,
        },
        [
          !isUndef(cbDesc.indicator) ? ItemIndicator({ checked: reactiveChecked }, cbDesc.indicator) : null,
          !isUndef(cbDesc.label) ? cbDesc.label : cbDesc.value,
          !isUndef(cbDesc.description) ? ItemDescription({}, cbDesc.description) : null,
          cbDesc.children,
          descChildren,
        ],
      );
    }

    if (initialDesc.type === "radio-group") {
      const rgDesc = initialDesc as MenuRadioGroupData;
      const rg = createRadioGroup({
        value: rgDesc.value,
        defaultValue: rgDesc.defaultValue,
        onChange: rgDesc.onChange,
        disabled: rgDesc.disabled,
      });

      const renderStaticRadio = (radio: MenuRadioItemDescriptor): SeidrChild => {
        const { children: radioDescChildren, ...radioDescProps } = radio.props ?? {};
        const isRadioSelected = rg.isSelected(radio.value);
        const reactiveTextValue = !isUndef(radio.textValue) ? mapReactive(radio.textValue, (v) => v) : undefined;
        return rg.RadioItem(
          {
            value: radio.value,
            disabled: radio.disabled,
            textValue: reactiveTextValue,
            closeOnSelect: radio.closeOnSelect,
            onSelect: radio.onSelect,
            ...radioDescProps,
          },
          [
            !isUndef(radio.indicator) ? ItemIndicator({ checked: isRadioSelected }, radio.indicator) : null,
            !isUndef(radio.label) ? radio.label : radio.value,
            !isUndef(radio.description) ? ItemDescription({}, radio.description) : null,
            radio.children,
            radioDescChildren,
          ],
        );
      };

      const renderedRadioList: SeidrChild = isValue<MenuRadioItemDescriptor[]>(rgDesc.items)
        ? List<MenuRadioItemDescriptor, string>(
            rgDesc.items,
            (radio) => (!isUndef(radio.key) ? String(radio.key) : radio.value),
            (radioVal) => {
              const initialRadio = radioVal();
              const { children: radioDescChildren, ...radioDescProps } = initialRadio.props ?? {};
              const radioDisabled = combineReactive(
                [radioVal, isValue(initialRadio.disabled) ? initialRadio.disabled : undefined],
                () => Boolean(unwrapValue(radioVal().disabled)),
              );
              const radioTextValue = combineReactive(
                [radioVal, isValue(initialRadio.textValue) ? initialRadio.textValue : undefined],
                () => {
                  const tv = radioVal().textValue;
                  return !isUndef(tv) ? unwrapValue(tv) : undefined;
                },
              );
              const hasIndicator = radioVal.as((r) => !isUndef(r.indicator));
              const indicatorContent = radioVal.as((r) => r.indicator);
              const labelContent = radioVal.as((r) => (!isUndef(r.label) ? r.label : r.value));
              const hasDescription = radioVal.as((r) => !isUndef(r.description));
              const descriptionContent = radioVal.as((r) => r.description);
              const trailingChildren = radioVal.as((r) => r.children);
              const isRadioSelected = rg.isSelected(initialRadio.value);

              return rg.RadioItem(
                {
                  value: initialRadio.value,
                  disabled: radioDisabled,
                  textValue: radioTextValue,
                  closeOnSelect: initialRadio.closeOnSelect,
                  onSelect: () => {
                    radioVal().onSelect?.();
                  },
                  ...radioDescProps,
                },
                [
                  Show(hasIndicator, () => ItemIndicator({ checked: isRadioSelected }, indicatorContent)),
                  labelContent,
                  Show(hasDescription, () => ItemDescription({}, descriptionContent)),
                  trailingChildren,
                  radioDescChildren,
                ],
              );
            },
          )
        : rgDesc.items.map(renderStaticRadio);

      return rg.Root({ id: rgDesc.id }, [
        !isUndef(rgDesc.label) ? GroupLabel({}, rgDesc.label) : null,
        renderedRadioList,
      ]);
    }

    if (initialDesc.type === "sub") {
      const subDesc = initialDesc as MenuSubMenuData;
      const subCoord = createSub();
      const subContentEl = renderMenuPanel(
        {
          menu: subCoord,
          defaultDataComponent: dataComponent,
          dataPart: DATA_PART_SUB_CONTENT,
          isSub: true,
          renderChildren: () => subCoord.List(subDesc.items, listOptions),
        },
        {},
      );
      const shouldPortalSub = options.portal ?? Boolean(subCoord.portalTarget);
      const renderedSubContent = shouldPortalSub
        ? subCoord.Portal({ target: subCoord.portalTarget, portal: true }, subContentEl)
        : subContentEl;

      return Sub({ subInstance: subCoord }, [
        SubTrigger(
          {
            subInstance: subCoord,
            value: subDesc.value,
            disabled: subDesc.disabled,
            textValue: !isUndef(subDesc.textValue) ? mapReactive(subDesc.textValue, (v) => v) : undefined,
          },
          [!isUndef(subDesc.label) ? subDesc.label : subDesc.value],
        ),
        renderedSubContent,
      ]);
    }

    const stdDesc = initialDesc as MenuItemData;
    const { children: descChildren, ...descProps } = stdDesc.props ?? {};
    const reactiveTextValue = !isUndef(stdDesc.textValue) ? mapReactive(stdDesc.textValue, (v) => v) : undefined;

    return Item(
      {
        value: stdDesc.value,
        disabled: stdDesc.disabled,
        closeOnSelect: stdDesc.closeOnSelect,
        onSelect: stdDesc.onSelect,
        textValue: reactiveTextValue,
        ...itemProps,
        ...descProps,
      },
      [
        !isUndef(stdDesc.icon) ? Icon({}, stdDesc.icon) : null,
        stdDesc.label ?? stdDesc.value ?? "",
        !isUndef(stdDesc.description) ? ItemDescription({}, stdDesc.description) : null,
        stdDesc.children,
        descChildren,
      ],
    );
  };

  const ListHelper = (
    itemsProp: ReactiveValue<MenuItemDescriptor[]>,
    listOptions: MenuListRenderOptions = {},
  ): SeidrChild => {
    const { renderItem, itemProps } = listOptions;

    if (!isValue<MenuItemDescriptor[]>(itemsProp)) {
      if (renderItem) {
        return itemsProp.map((desc) =>
          renderItem(createValue(desc, { hydrate: false }), getDescriptorKey(desc), menuInstance),
        );
      }
      return itemsProp.map((desc) => renderStaticDescriptor(desc, listOptions));
    }

    return List<MenuItemDescriptor, string>(itemsProp, getDescriptorKey, (itemVal, itemKey) => {
      if (renderItem) {
        return renderItem(itemVal, String(itemKey), menuInstance);
      }

      const initialDesc = itemVal();

      if (initialDesc.type === "separator") {
        return Separator({ id: initialDesc.id });
      }

      if (initialDesc.type === "group") {
        const groupDesc = initialDesc as MenuGroupData;
        const hasLabel = itemVal.as((d) => d.type === "group" && !isUndef(d.label));
        const labelContent = itemVal.as((d) => (d.type === "group" ? d.label : undefined));
        const nestedItems = combineReactive([itemVal, isValue(groupDesc.items) ? groupDesc.items : undefined], () => {
          const current = itemVal();
          return current.type === "group" ? unwrapValue(current.items) : [];
        });

        return Group({ id: groupDesc.id }, [
          Show(hasLabel, () => GroupLabel({}, labelContent)),
          ListHelper(nestedItems, listOptions),
        ]);
      }

      if (initialDesc.type === "checkbox") {
        const cbDesc = initialDesc as MenuCheckboxItemData;
        const { children: descChildren, ...descProps } = cbDesc.props ?? {};

        const localChecked = isUndef(cbDesc.checked)
          ? createValue<boolean | "mixed">(cbDesc.defaultChecked ?? false, { hydrate: false })
          : undefined;
        const reactiveChecked: ReactiveValue<boolean | "mixed"> = localChecked
          ? localChecked
          : isValue<boolean | "mixed">(cbDesc.checked)
            ? cbDesc.checked
            : itemVal.as((d) => (d.type === "checkbox" ? (unwrapValue(d.checked) ?? false) : false));

        const reactiveDisabled = combineReactive(
          [itemVal, isValue(cbDesc.disabled) ? cbDesc.disabled : undefined],
          () => {
            const d = itemVal();
            return d.type === "checkbox" ? Boolean(unwrapValue(d.disabled)) : false;
          },
        );

        const reactiveTextValue = combineReactive(
          [itemVal, isValue(cbDesc.textValue) ? cbDesc.textValue : undefined],
          () => {
            const d = itemVal();
            return d.type === "checkbox" && !isUndef(d.textValue) ? unwrapValue(d.textValue) : undefined;
          },
        );

        const hasIndicator = itemVal.as((d) => d.type === "checkbox" && !isUndef(d.indicator));
        const indicatorContent = itemVal.as((d) => (d.type === "checkbox" ? d.indicator : undefined));
        const labelContent = itemVal.as((d) => (d.type === "checkbox" ? (!isUndef(d.label) ? d.label : d.value) : ""));
        const hasDescription = itemVal.as((d) => d.type === "checkbox" && !isUndef(d.description));
        const descriptionContent = itemVal.as((d) => (d.type === "checkbox" ? d.description : undefined));
        const trailingChildren = itemVal.as((d) => (d.type === "checkbox" ? d.children : undefined));

        return CheckboxItem(
          {
            value: cbDesc.value,
            checked: localChecked ? undefined : reactiveChecked,
            defaultChecked: cbDesc.defaultChecked,
            onChange: (next) => {
              localChecked?.(next);
              const current = itemVal();
              if (current.type === "checkbox") {
                current.onChange?.(next);
              }
            },
            disabled: reactiveDisabled,
            textValue: reactiveTextValue,
            closeOnSelect: cbDesc.closeOnSelect,
            onSelect: () => {
              const current = itemVal();
              if (current.type === "checkbox") {
                current.onSelect?.();
              }
            },
            ...descProps,
          },
          [
            Show(hasIndicator, () => ItemIndicator({ checked: reactiveChecked }, indicatorContent)),
            labelContent,
            Show(hasDescription, () => ItemDescription({}, descriptionContent)),
            trailingChildren,
            descChildren,
          ],
        );
      }

      if (initialDesc.type === "radio-group") {
        const rgDesc = initialDesc as MenuRadioGroupData;
        const rgDisabled = combineReactive([itemVal, isValue(rgDesc.disabled) ? rgDesc.disabled : undefined], () => {
          const d = itemVal();
          return d.type === "radio-group" ? Boolean(unwrapValue(d.disabled)) : false;
        });

        const rg = createRadioGroup({
          value: rgDesc.value,
          defaultValue: rgDesc.defaultValue,
          onChange: (next) => {
            const current = itemVal();
            if (current.type === "radio-group") {
              current.onChange?.(next);
            }
          },
          disabled: rgDisabled,
        });

        const hasGroupLabel = itemVal.as((d) => d.type === "radio-group" && !isUndef(d.label));
        const groupLabelContent = itemVal.as((d) => (d.type === "radio-group" ? d.label : undefined));

        const radioItemsObservable: DerivedValue<MenuRadioItemDescriptor[]> = isValue(rgDesc.items)
          ? mergeValues(
              () => {
                const current = itemVal();
                return current.type === "radio-group" ? unwrapValue(current.items) : [];
              },
              { parents: [itemVal, rgDesc.items] },
            )
          : itemVal.as((current) => (current.type === "radio-group" ? unwrapValue(current.items) : []));

        const renderedRadioList = List<MenuRadioItemDescriptor, string>(
          radioItemsObservable,
          (radio) => (!isUndef(radio.key) ? String(radio.key) : radio.value),
          (radioVal) => {
            const initialRadio = radioVal();
            const { children: radioDescChildren, ...radioDescProps } = initialRadio.props ?? {};
            const radioDisabled = combineReactive(
              [radioVal, isValue(initialRadio.disabled) ? initialRadio.disabled : undefined],
              () => Boolean(unwrapValue(radioVal().disabled)),
            );
            const radioTextValue = combineReactive(
              [radioVal, isValue(initialRadio.textValue) ? initialRadio.textValue : undefined],
              () => {
                const tv = radioVal().textValue;
                return !isUndef(tv) ? unwrapValue(tv) : undefined;
              },
            );
            const hasIndicator = radioVal.as((r) => !isUndef(r.indicator));
            const indicatorContent = radioVal.as((r) => r.indicator);
            const labelContent = radioVal.as((r) => (!isUndef(r.label) ? r.label : r.value));
            const hasDescription = radioVal.as((r) => !isUndef(r.description));
            const descriptionContent = radioVal.as((r) => r.description);
            const trailingChildren = radioVal.as((r) => r.children);
            const isRadioSelected = rg.isSelected(initialRadio.value);

            return rg.RadioItem(
              {
                value: initialRadio.value,
                disabled: radioDisabled,
                textValue: radioTextValue,
                closeOnSelect: initialRadio.closeOnSelect,
                onSelect: () => {
                  radioVal().onSelect?.();
                },
                ...radioDescProps,
              },
              [
                Show(hasIndicator, () => ItemIndicator({ checked: isRadioSelected }, indicatorContent)),
                labelContent,
                Show(hasDescription, () => ItemDescription({}, descriptionContent)),
                trailingChildren,
                radioDescChildren,
              ],
            );
          },
        );

        return rg.Root({ id: rgDesc.id }, [
          Show(hasGroupLabel, () => GroupLabel({}, groupLabelContent)),
          renderedRadioList,
        ]);
      }

      if (initialDesc.type === "sub") {
        const subDesc = initialDesc as MenuSubMenuData;
        const subCoord = createSub();
        const subDisabled = combineReactive([itemVal, isValue(subDesc.disabled) ? subDesc.disabled : undefined], () => {
          const d = itemVal();
          return d.type === "sub" ? Boolean(unwrapValue(d.disabled)) : false;
        });
        const subTextValue = combineReactive(
          [itemVal, isValue(subDesc.textValue) ? subDesc.textValue : undefined],
          () => {
            const d = itemVal();
            return d.type === "sub" && !isUndef(d.textValue) ? unwrapValue(d.textValue) : undefined;
          },
        );
        const subLabel = itemVal.as((d) => (d.type === "sub" ? (!isUndef(d.label) ? d.label : d.value) : ""));
        const subItems = combineReactive([itemVal, isValue(subDesc.items) ? subDesc.items : undefined], () => {
          const current = itemVal();
          return current.type === "sub" ? unwrapValue(current.items) : [];
        });

        const subContentEl = renderMenuPanel(
          {
            menu: subCoord,
            defaultDataComponent: dataComponent,
            dataPart: DATA_PART_SUB_CONTENT,
            isSub: true,
            renderChildren: () => subCoord.List(subItems, listOptions),
          },
          {},
        );
        const shouldPortalSub = options.portal ?? Boolean(subCoord.portalTarget);
        const renderedSubContent = shouldPortalSub
          ? subCoord.Portal({ target: subCoord.portalTarget, portal: true }, subContentEl)
          : subContentEl;

        return Sub({ subInstance: subCoord }, [
          SubTrigger({ subInstance: subCoord, value: subDesc.value, disabled: subDisabled, textValue: subTextValue }, [
            subLabel,
          ]),
          renderedSubContent,
        ]);
      }

      // Standard "item"
      const stdDesc = initialDesc as MenuItemData;
      const { children: descChildren, ...descProps } = stdDesc.props ?? {};
      const itemDisabled = combineReactive([itemVal, isValue(stdDesc.disabled) ? stdDesc.disabled : undefined], () => {
        const d = itemVal() as MenuItemData;
        return isUndef(d.type) || d.type === "item" ? Boolean(unwrapValue(d.disabled)) : false;
      });
      const itemTextValue = combineReactive(
        [itemVal, isValue(stdDesc.textValue) ? stdDesc.textValue : undefined],
        () => {
          const d = itemVal() as MenuItemData;
          return (isUndef(d.type) || d.type === "item") && !isUndef(d.textValue) ? unwrapValue(d.textValue) : undefined;
        },
      );
      const hasIcon = itemVal.as((d) => !isUndef((d as MenuItemData).icon));
      const iconContent = itemVal.as((d) => (d as MenuItemData).icon);
      const labelContent = itemVal.as((d) => (d as MenuItemData).label ?? (d as MenuItemData).value ?? "");
      const hasDescription = itemVal.as((d) => !isUndef((d as MenuItemData).description));
      const descriptionContent = itemVal.as((d) => (d as MenuItemData).description);
      const trailingChildren = itemVal.as((d) => (d as MenuItemData).children);

      return Item(
        {
          value: stdDesc.value,
          disabled: itemDisabled,
          closeOnSelect: stdDesc.closeOnSelect,
          onSelect: () => {
            const current = itemVal() as MenuItemData;
            if (isUndef(current.type) || current.type === "item") {
              current.onSelect?.();
            }
          },
          textValue: itemTextValue,
          ...itemProps,
          ...descProps,
        },
        [
          Show(hasIcon, () => Icon({}, iconContent)),
          labelContent,
          Show(hasDescription, () => ItemDescription({}, descriptionContent)),
          trailingChildren,
          descChildren,
        ],
      );
    });
  };

  const menuInstance: MenuInstance = {
    ...instance,
    Root,
    Trigger,
    Portal: PortalHelper,
    Content,
    Item,
    CheckboxItem,
    createRadioGroup,
    createSub,
    Sub,
    SubTrigger,
    SubContent,
    Separator,
    Group,
    GroupLabel,
    ItemLabel,
    ItemDescription,
    ItemIndicator,
    Icon,
    Arrow,
    List: ListHelper,
  };

  return menuInstance;
}
