import { isUndef } from "@fimbul-works/hvat";
import {
  $,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_TIME_FIELD, DATA_PART_SEPARATOR } from "../constants.js";
import type { TimeFieldSeparatorProps } from "./types.js";
import { resolveChildren } from "./util.js";

/**
 * Visual separator (e.g. ":") between time segments.
 */
export function TimeFieldSeparator<T extends keyof SeidrElementTagNameMap = "span">(
  props: TimeFieldSeparatorProps<T> = {} as TimeFieldSeparatorProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "span" as T,
    instance,
    dataComponent = DATA_COMPONENT_TIME_FIELD,
    children: propsChildren,
    ...rest
  } = props;

  if (!instance) {
    throw new SeidrError("TimeFieldSeparator requires an instance coordinator");
  }

  const resolvedChildren = resolveChildren(children, propsChildren);

  return $(
    as,
    {
      ariaHidden: "true",
      dataComponent,
      dataPart: DATA_PART_SEPARATOR,
      ...rest,
    } as SeidrElementProps<T>,
    isUndef(resolvedChildren) ? ":" : resolvedChildren,
  );
}
