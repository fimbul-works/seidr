import { isUndef } from "@fimbul-works/hvat";
import {
  $,
  handleLinkProps,
  isObservable,
  type LinkElementProps,
  resolvePropsAndChildren,
  type SeidrChild,
  type SeidrElementTagNameMap,
  SeidrError,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_BREADCRUMBS, DATA_PART_LINK } from "../constants.js";
import { combineReactive, orReactive, toDataAttr } from "../utils/reactive.js";
import type { BreadcrumbsLinkProps } from "./types.js";

/**
 * An accessible breadcrumb link representing an ancestor or the current page.
 */
export function BreadcrumbsLink<T extends keyof SeidrElementTagNameMap = "a">(
  propsOrChildren?: BreadcrumbsLinkProps<T> | SeidrChild,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const [props, content] = resolvePropsAndChildren<BreadcrumbsLinkProps<T>>(propsOrChildren, children);
  const {
    as = "a" as T,
    href,
    current = false,
    disabled = false,
    ariaCurrent = "page",
    role: customRole,
    tabIndex: customTabIndex,
    dataComponent = DATA_COMPONENT_BREADCRUMBS,
    dataPart = DATA_PART_LINK,
    instance,
    ...rest
  } = props;

  if (!instance) {
    throw new SeidrError("BreadcrumbsLink requires an instance coordinator");
  }

  const isEffectivelyDisabled = orReactive(current, disabled);
  const dataCurrent = toDataAttr(current);
  const resolvedARIACurrent =
    isObservable(current) || current
      ? combineReactive([current, ariaCurrent], () =>
          unwrapValue(current) ? (unwrapValue(ariaCurrent) ?? "page") : undefined,
        )
      : undefined;

  const processedProps = handleLinkProps(as, {
    dataComponent,
    dataPart,
    ...rest,
    ...(!isUndef(href) ? { href } : {}),
    ...(isEffectivelyDisabled !== false ? { disabled: isEffectivelyDisabled } : {}),
    ...(!isUndef(customRole) ? { role: customRole } : {}),
    ...(!isUndef(customTabIndex) ? { tabIndex: customTabIndex } : {}),
    ...(!isUndef(resolvedARIACurrent) ? { ariaCurrent: resolvedARIACurrent } : {}),
    ...(!isUndef(dataCurrent) ? { dataCurrent } : {}),
  } as LinkElementProps<T>);

  return $(as, processedProps, content);
}
