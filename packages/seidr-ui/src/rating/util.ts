import type { SeidrChild } from "@fimbul-works/seidr";

/**
 * Merges positional `children` and `props.children` without dropping falsy values like `0` or `""`.
 */
export function resolveChildren(children?: SeidrChild, propsChildren?: SeidrChild): SeidrChild | undefined {
  if (children === undefined) return propsChildren;
  if (propsChildren === undefined) return children;
  const list: SeidrChild[] = [];
  if (Array.isArray(children)) list.push(...children);
  else list.push(children);
  if (Array.isArray(propsChildren)) list.push(...propsChildren);
  else list.push(propsChildren);
  return list;
}
