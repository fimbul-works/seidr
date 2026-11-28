import { isNullish, isTruthy, isUndef } from "@fimbul-works/hvat";
import {
  $,
  handleLinkProps,
  isUrlActive,
  type LinkElementProps,
  resolvePropsAndChildren,
  type SeidrChild,
  type SeidrElementTagNameMap,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_LINK } from "../constants.js";
import { extractARIAProp } from "../utils/aria.js";
import { combineReactive, toDataAttr } from "../utils/reactive.js";
import type { ARIACurrentType, LinkProps } from "./types.js";

/**
 * Link component enables users to navigate to another page or resource while maintaining
 * compliance with WAI-ARIA guidelines.
 *
 * Automatically coordinates with Seidr's centralized navigation system,
 * supports active states (`data-current`, `aria-current`, `activeClass`),
 * and polymorphic elements (`as="span"`, `as="button"`, etc.).
 */
export function Link<T extends keyof SeidrElementTagNameMap = "a">(children?: SeidrChild): SeidrElementTagNameMap[T];
export function Link<T extends keyof SeidrElementTagNameMap = "a">(
  props: LinkProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T];
export function Link<T extends keyof SeidrElementTagNameMap = "a">(
  propsOrChildren?: LinkProps<T> | SeidrChild,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const [props, content] = resolvePropsAndChildren<LinkProps<T>>(propsOrChildren, children);
  const {
    href,
    as = "a" as T,
    disabled,
    exact,
    className: rawClassName,
    activeClass: activeClassName,
    inactiveClass: inactiveClassName,
    ariaCurrent: camelARIACurrent,
    ...rawRest
  } = props;

  const [kebabARIACurrent, restProps] = extractARIAProp(rawRest, ["aria-current"]);
  const ariaCurrent = (kebabARIACurrent ?? camelARIACurrent ?? "page") as ARIACurrentType;

  const isActive = isNullish(href) ? undefined : isUrlActive(href, { exact });

  // Class name resolution based on active/inactive states
  const hasDynamicClass = !isUndef(activeClassName) || !isUndef(inactiveClassName);
  const className = hasDynamicClass
    ? combineReactive([isActive, activeClassName, inactiveClassName, rawClassName], () => {
        const classes = [
          unwrapValue(rawClassName),
          isActive?.() ? unwrapValue(activeClassName) : unwrapValue(inactiveClassName),
        ].filter(isTruthy);
        return classes.length > 0 ? classes.join(" ") : undefined;
      })
    : rawClassName;

  // ARIA current attribute resolution when active
  const resolvedARIACurrent = isActive
    ? combineReactive([isActive, ariaCurrent], () => {
        if (!isActive()) {
          return undefined;
        }
        const val = unwrapValue(ariaCurrent);
        return val === false ? undefined : val === true || isNullish(val) ? "page" : val;
      })
    : undefined;

  const dataCurrent = isActive ? toDataAttr(isActive) : undefined;

  const processedProps = handleLinkProps(as, {
    dataComponent: DATA_COMPONENT_LINK,
    ...restProps,
    ...(dataCurrent !== undefined ? { dataCurrent } : {}),
    ...(href !== undefined ? { href } : {}),
    ...(disabled !== undefined ? { disabled } : {}),
    ...(className !== undefined ? { className } : {}),
    ...(resolvedARIACurrent !== undefined ? { ariaCurrent: resolvedARIACurrent } : {}),
  } as LinkElementProps<T>);

  return $(as, processedProps, content);
}
