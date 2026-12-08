import { isArr, isFn, isObj, isUndef } from "@fimbul-works/hvat";
import {
  createComponent,
  getAppState,
  isValue,
  List,
  mergeValues,
  type SeidrChild,
  Show,
  unwrapValue,
} from "@fimbul-works/seidr";
import { combineReactive } from "../utils/reactive.js";
import { createBreadcrumbs } from "./create-breadcrumbs.js";
import type {
  BreadcrumbItemDescriptor,
  BreadcrumbsLinkProps,
  BreadcrumbsProps,
  BreadcrumbsRootProps,
} from "./types.js";

const DATA_KEY_BREADCRUMB_OBJECT_KEYS = "seidr-ui.breadcrumbs.object-keys";
const DATA_KEY_BREADCRUMB_OBJECT_KEY_SEQ = "seidr-ui.breadcrumbs.object-key-seq";

function getObjectKey(obj: object): string {
  const appState = getAppState();
  const objectKeys = appState.getData(DATA_KEY_BREADCRUMB_OBJECT_KEYS, new WeakMap<object, number>());
  let key = objectKeys.get(obj);
  if (isUndef(key)) {
    key = appState.getData(DATA_KEY_BREADCRUMB_OBJECT_KEY_SEQ, 0) + 1;
    appState.setData(DATA_KEY_BREADCRUMB_OBJECT_KEY_SEQ, key);
    objectKeys.set(obj, key);
  }
  return `obj:${key}`;
}

function getBreadcrumbKey(item: BreadcrumbItemDescriptor): string {
  const rawHref = unwrapValue(item.href);
  if (!isUndef(rawHref)) {
    return `href:${rawHref instanceof URL ? rawHref.href : rawHref}`;
  }
  const { label } = item;
  if (isObj(label) || isFn(label)) {
    return `label:${getObjectKey(label)}`;
  }
  return `label:${String(label)}`;
}

/**
 * Unified all-in-one Breadcrumbs component.
 * Creates an accessible breadcrumb navigation hierarchy with WAI-ARIA compliance.
 */
export const Breadcrumbs = createComponent((props: BreadcrumbsProps = {}) => {
  const { id, separator = "/", ariaLabel = "Breadcrumbs", items, className, rootProps = {}, listProps = {} } = props;

  const breadcrumbs = createBreadcrumbs({
    id,
    separator,
    ariaLabel,
  });

  let listChildren: SeidrChild = [];

  if (isValue<BreadcrumbItemDescriptor[]>(items)) {
    listChildren = List(items, getBreadcrumbKey, (itemVal) => {
      const initialItem = itemVal();

      const isLast = mergeValues(
        () => {
          const arr = items();
          if (!arr?.length) return true;
          return getBreadcrumbKey(arr[arr.length - 1]) === getBreadcrumbKey(itemVal());
        },
        {
          parents: [items, itemVal],
        },
      );

      const currentVal = combineReactive([itemVal, isLast, initialItem.current], () => {
        const item = itemVal();
        if (!isUndef(item.current)) {
          return Boolean(unwrapValue(item.current));
        }
        return isLast();
      });

      const hrefVal = combineReactive([itemVal, initialItem.href], () => unwrapValue(itemVal().href));
      const disabledVal = combineReactive([itemVal, initialItem.disabled], () =>
        Boolean(unwrapValue(itemVal().disabled)),
      );
      const ariaCurrentVal = combineReactive([itemVal, initialItem.ariaCurrent], () =>
        unwrapValue(itemVal().ariaCurrent),
      );
      const labelVal = combineReactive([itemVal, initialItem.label], () => unwrapValue(itemVal().label));

      const linkEl = breadcrumbs.Link(
        {
          as: initialItem.as,
          href: hrefVal,
          current: currentVal,
          disabled: disabledVal,
          ariaCurrent: ariaCurrentVal,
          onclick: (e: MouseEvent) => itemVal().onclick?.(e),
          ...initialItem.linkProps,
        } as BreadcrumbsLinkProps,
        labelVal,
      );

      const separatorEl = Show(
        isLast.as((last) => !last),
        () => breadcrumbs.Separator(),
      );

      return breadcrumbs.Item(initialItem.itemProps ?? {}, [linkEl, separatorEl]);
    });
  } else if (isArr(items)) {
    listChildren = items.map((item, index) => {
      const isLast = index === items.length - 1;
      const { href, label, current, disabled, ariaCurrent, as, itemProps, linkProps, onclick } = item;

      const linkEl = breadcrumbs.Link(
        {
          as,
          href,
          current: current ?? isLast,
          disabled,
          ariaCurrent,
          onclick,
          ...linkProps,
        } as BreadcrumbsLinkProps,
        label,
      );

      return breadcrumbs.Item(itemProps ?? {}, isLast ? linkEl : [linkEl, breadcrumbs.Separator()]);
    });
  }

  return breadcrumbs.Root(
    {
      className,
      ...rootProps,
    } as BreadcrumbsRootProps<"nav">,
    [breadcrumbs.List(listProps, listChildren)],
  );
}, "Breadcrumbs");
