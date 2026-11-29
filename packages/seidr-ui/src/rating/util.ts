import { isArr, isUndef } from "@fimbul-works/hvat";
import type { SeidrChild } from "@fimbul-works/seidr";

/**
 * Merges positional `children` and `props.children` without dropping falsy values like `0` or `""`.
 */
export function resolveChildren(children?: SeidrChild, propsChildren?: SeidrChild): SeidrChild | undefined {
  if (isUndef(children)) return propsChildren;
  if (isUndef(propsChildren)) return children;

  const list: SeidrChild[] = [];
  if (isArr(children)) list.push(...children);
  else list.push(children);

  if (isArr(propsChildren)) list.push(...propsChildren);
  else list.push(propsChildren);

  return list;
}
