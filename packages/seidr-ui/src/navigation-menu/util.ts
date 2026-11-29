import { isArr, isUndef } from "@fimbul-works/hvat";
import type { SeidrChild } from "@fimbul-works/seidr";

/**
 * Combines positional `children` and `props.children` without dropping falsy values like `0` or `""`.
 */
export function resolveNavigationMenuChildren(children?: SeidrChild, propsChildren?: SeidrChild): SeidrChild {
  const hasChildren = !isUndef(children) && children !== null;
  const hasPropsChildren = !isUndef(propsChildren) && propsChildren !== null;
  if (!hasChildren && !hasPropsChildren) return undefined;
  if (hasChildren && !hasPropsChildren) return children;
  if (!hasChildren && hasPropsChildren) return propsChildren;
  return [...(isArr(children) ? children : [children]), ...(isArr(propsChildren) ? propsChildren : [propsChildren])];
}
