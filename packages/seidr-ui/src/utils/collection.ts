import { isArr, isObj } from "@fimbul-works/hvat";
import {
  $,
  createValue,
  type DerivedValue,
  type DerivedValueOptions,
  isValue,
  List,
  type Observable,
  type ReactiveValue,
  type SeidrChild,
  type Value,
} from "@fimbul-works/seidr";

/**
 * Minimal shape for a collection item descriptor shared across Listbox, Select, Combobox, and Search.
 */
export interface CollectionItemLike {
  type?: "item";
  value: string;
  label?: SeidrChild;
  textValue?: string;
  disabled?: boolean;
  description?: SeidrChild;
}

/**
 * Minimal shape for a grouped collection section descriptor.
 */
export interface CollectionSectionLike<TItem extends CollectionItemLike = CollectionItemLike> {
  type?: "section";
  key: string;
  label: SeidrChild;
  items: readonly TItem[];
}

/**
 * Covariant read-only observable value interface supporting reading, watching, binding, and deriving via `.as()`.
 * Accepts both mutable `Value<T>` and read-only `DerivedValue<T>` without unsafe casts.
 */
export interface ReadableObservableValue<T> {
  (): T;
  watch: Observable<T>["watch"];
  bind: Observable<T>["bind"];
  as<D>(transformFn: (value: T) => D, options?: DerivedValueOptions): DerivedValue<D>;
}

/**
 * Static or reactive collection node list.
 */
export type ReactiveNodeList<TNode> = readonly TNode[] | ReadableObservableValue<readonly TNode[]>;

/**
 * Options passed to a coordinator's `createItem` factory when rendering collection items.
 */
export interface CollectionListItemFactoryOptions {
  value: string;
  disabled?: ReactiveValue<boolean>;
  textValue?: ReactiveValue<string | undefined>;
}

/**
 * Base props passed to a coordinator's `Item` helper by default item rendering.
 */
export interface CollectionListItemProps {
  value: string;
  label?: SeidrChild;
  textValue?: ReactiveValue<string | undefined>;
  description?: SeidrChild;
  disabled?: ReactiveValue<boolean>;
  indicator?: SeidrChild;
}

/**
 * Render customization options for a collection `List` helper.
 */
export interface CollectionListRenderOptions<
  TItem extends CollectionItemLike = CollectionItemLike,
  TSection extends CollectionSectionLike<TItem> = CollectionSectionLike<TItem>,
  TItemInstance = unknown,
  TItemExtraProps extends object = Record<string, unknown>,
> {
  /** Custom item renderer receiving a reactive item observable, item key, and bound item coordinator. */
  renderItem?: (itemValue: ReadableObservableValue<TItem>, key: string, item: TItemInstance) => SeidrChild;
  /** Custom section renderer receiving a reactive section observable and section key. */
  renderSection?: (sectionValue: ReadableObservableValue<TSection>, key: string) => SeidrChild;
  /** Default selection indicator content forwarded to items. */
  indicator?: SeidrChild;
  /** Extra props merged onto each default-rendered item. */
  itemProps?: TItemExtraProps;
}

/**
 * Coordinator primitives required by {@link createCollectionListHelper}.
 */
export interface CollectionListHelperConfig<TItemInstance, TItemExtraProps extends object = Record<string, unknown>> {
  createItem: (options: CollectionListItemFactoryOptions) => TItemInstance;
  Item: (props: CollectionListItemProps & Partial<TItemExtraProps>) => SeidrChild;
  Section: (props: { id?: string }, children?: SeidrChild) => SeidrChild;
  SectionLabel: (props: Record<string, never>, children?: SeidrChild) => SeidrChild;
}

/**
 * Type guard identifying whether a collection node is a section node (`type: "section"` or `Array.isArray(node.items)`).
 */
export function isCollectionSection<TNode>(
  node: TNode,
): node is Extract<TNode, { readonly items: readonly unknown[] }> {
  if (!isObj(node)) {
    return false;
  }
  if ("type" in node && node.type === "section") {
    return true;
  }
  return "items" in node && isArr(node.items);
}

/**
 * Recursively flattens a hierarchical array of collection items and sections into a flat array of items.
 */
export function flattenNodes<TItem, TSection extends { readonly items: readonly (TItem | TSection)[] } = never>(
  nodes: readonly (TItem | TSection)[],
): Exclude<TItem, { readonly items: readonly unknown[] }>[] {
  const result: Exclude<TItem, { readonly items: readonly unknown[] }>[] = [];

  for (const node of nodes) {
    if (isCollectionSection(node)) {
      const childNodes = node.items as readonly (TItem | TSection)[];
      result.push(...flattenNodes<TItem, TSection>(childNodes));
    } else {
      result.push(node as Exclude<TItem, { readonly items: readonly unknown[] }>);
    }
  }

  return result;
}

/**
 * Adapts a read-only or mutable array observable into a `Value<readonly T[]>` accepted by Seidr Core's `List`
 * without mutating derived values or using unsafe type assertions.
 */
function toListObservable<T>(source: ReadableObservableValue<readonly T[]>): Value<readonly T[]> {
  if (isValue<readonly T[]>(source)) {
    return source;
  }
  const state = createValue<readonly T[]>(source(), { hydrate: false });
  source.watch((next) => {
    state(next);
  });
  return state;
}

function getCollectionNodeKey<TItem extends CollectionItemLike, TSection extends CollectionSectionLike<TItem>>(
  node: TItem | TSection,
): string {
  if (isCollectionSection(node)) {
    return (node as TSection).key;
  }
  return (node as TItem).value;
}

/**
 * Builds a reusable collection `List` helper parameterized over a component coordinator's
 * `{ createItem, Item, Section, SectionLabel }` primitives.
 *
 * - Keeps static arrays static when using default rendering (zero observable / `List` allocation).
 * - Preserves full in-place reactivity (`label`, `description`, `textValue`, `disabled`) for reactive node lists.
 */
export function createCollectionListHelper<
  TItem extends CollectionItemLike,
  TSection extends CollectionSectionLike<TItem>,
  TItemInstance,
  TItemExtraProps extends object = Record<string, unknown>,
>(
  config: CollectionListHelperConfig<TItemInstance, TItemExtraProps>,
): (
  items: ReactiveNodeList<TItem | TSection>,
  options?: CollectionListRenderOptions<TItem, TSection, TItemInstance, TItemExtraProps>,
) => SeidrChild {
  const { createItem, Item, Section, SectionLabel } = config;

  return (
    itemsProp: ReactiveNodeList<TItem | TSection>,
    listOptions: CollectionListRenderOptions<TItem, TSection, TItemInstance, TItemExtraProps> = {},
  ): SeidrChild => {
    const { renderItem, renderSection, indicator, itemProps } = listOptions;

    const renderStaticItem = (item: TItem): SeidrChild => {
      if (renderItem) {
        const itemVal = createValue<TItem>(item, { hydrate: false });
        const itemInstance = createItem({
          value: item.value,
          disabled: Boolean(item.disabled),
          textValue: item.textValue,
        });
        return renderItem(itemVal, item.value, itemInstance);
      }

      return Item({
        label: item.label ?? item.value,
        textValue: item.textValue,
        description: item.description,
        disabled: Boolean(item.disabled),
        indicator,
        ...itemProps,
        value: item.value,
      } as CollectionListItemProps & Partial<TItemExtraProps>);
    };

    const renderStaticSection = (section: TSection): SeidrChild => {
      if (renderSection) {
        const sectionVal = createValue<TSection>(section, { hydrate: false });
        return renderSection(sectionVal, section.key);
      }

      return Section({ id: section.key }, [
        SectionLabel({}, section.label),
        $(
          "ul",
          { role: "group" },
          (section.items ?? []).map((child) => renderStaticItem(child)),
        ),
      ]);
    };

    if (typeof itemsProp !== "function") {
      return itemsProp.map((node) =>
        isCollectionSection(node) ? renderStaticSection(node as TSection) : renderStaticItem(node as TItem),
      );
    }

    const renderReactiveItem = (itemVal: ReadableObservableValue<TItem>): SeidrChild => {
      const itemKey = itemVal().value;
      const reactiveDisabled = itemVal.as((i) => Boolean(i.disabled));
      const reactiveTextValue = itemVal.as((i) => i.textValue);

      if (renderItem) {
        const itemInstance = createItem({
          value: itemKey,
          disabled: reactiveDisabled,
          textValue: reactiveTextValue,
        });
        return renderItem(itemVal, itemKey, itemInstance);
      }

      return Item({
        label: itemVal.as((i) => i.label ?? i.value),
        textValue: reactiveTextValue,
        description: itemVal.as((i) => i.description),
        disabled: reactiveDisabled,
        indicator,
        ...itemProps,
        value: itemKey,
      } as CollectionListItemProps & Partial<TItemExtraProps>);
    };

    const renderReactiveSection = (sectionVal: ReadableObservableValue<TSection>, secKey: string): SeidrChild => {
      if (renderSection) {
        return renderSection(sectionVal, secKey);
      }

      const sectionItems = sectionVal.as((s) => s.items ?? []);
      return Section({ id: secKey }, [
        SectionLabel(
          {},
          sectionVal.as((s) => s.label),
        ),
        $("ul", { role: "group" }, [
          List<TItem, string>(
            toListObservable(sectionItems),
            (item) => item.value,
            (childItemVal) => renderReactiveItem(childItemVal),
          ),
        ]),
      ]);
    };

    return List<TItem | TSection, string>(toListObservable(itemsProp), getCollectionNodeKey, (nodeVal) => {
      const initialNode = nodeVal();

      if (isCollectionSection(initialNode)) {
        const initialSection = initialNode as TSection;
        const secVal = nodeVal.as((n) => (isCollectionSection(n) ? (n as TSection) : initialSection));
        return renderReactiveSection(secVal, initialSection.key);
      }

      const initialItem = initialNode as TItem;
      const itemVal = nodeVal.as((n) => (isCollectionSection(n) ? initialItem : (n as TItem)));
      return renderReactiveItem(itemVal);
    });
  };
}
