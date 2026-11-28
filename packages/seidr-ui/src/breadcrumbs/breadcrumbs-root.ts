import {
  $,
  resolvePropsAndChildren,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_BREADCRUMBS, DATA_PART_ROOT } from "../constants.js";
import type { BreadcrumbsRootProps } from "./types.js";

/**
 * Navigation landmark container for breadcrumbs.
 */
export function BreadcrumbsRoot<T extends keyof SeidrElementTagNameMap = "nav">(
  propsOrChildren?: BreadcrumbsRootProps<T> | SeidrChild,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const [props, content] = resolvePropsAndChildren<BreadcrumbsRootProps<T>>(propsOrChildren, children);
  const {
    as = "nav" as T,
    instance,
    id,
    ariaLabel,
    dataComponent = DATA_COMPONENT_BREADCRUMBS,
    dataPart = DATA_PART_ROOT,
    ...rest
  } = props;

  if (!instance) {
    throw new SeidrError("BreadcrumbsRoot requires an instance coordinator");
  }

  return $(
    as,
    {
      id: id ?? instance.id,
      ariaLabel: ariaLabel ?? instance.ariaLabel,
      dataComponent,
      dataPart,
      ...rest,
    } as SeidrElementProps<T>,
    content,
  );
}
