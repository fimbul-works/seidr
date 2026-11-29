import {
  $,
  type ARIARole,
  type ReactiveARIAValue,
  type ReactiveValue,
  resolvePropsAndChildren,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_SEPARATOR } from "./constants.js";
import { mapReactive } from "./utils/reactive.js";
import { isUndef } from "@fimbul-works/hvat";

export type Orientation = "horizontal" | "vertical";

export interface SeparatorOptions<T extends keyof SeidrElementTagNameMap = "hr"> {
  /**
   * The HTML element tag name to render.
   * @default "hr"
   */
  as?: T;
  /**
   * The orientation of the separator.
   * @default "horizontal"
   */
  orientation?: ReactiveValue<Orientation>;
  /**
   * ARIA role for the separator.
   * Defaults to "separator" if `as` is not "hr", or undefined if native hr.
   */
  role?: ReactiveARIAValue<ARIARole>;
}

export type SeparatorProps<T extends keyof SeidrElementTagNameMap = "hr"> = SeparatorOptions<T> &
  Omit<SeidrElementProps<T>, "role">;

/**
 * A separator visually or semantically separates content.
 */
export function Separator<T extends keyof SeidrElementTagNameMap = "hr">(
  children?: SeidrChild,
): SeidrElementTagNameMap[T];
export function Separator<T extends keyof SeidrElementTagNameMap = "hr">(
  props: SeparatorProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T];
export function Separator<T extends keyof SeidrElementTagNameMap = "hr">(
  propsOrChildren?: SeparatorProps<T> | SeidrChild,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const [props, content] = resolvePropsAndChildren<SeparatorProps<T>>(propsOrChildren, children);
  const { as = "hr" as T, orientation = "horizontal", role, ...rest } = props;

  const resolvedRole = role ?? (as !== "hr" ? "separator" : undefined);
  const ariaOrientation = mapReactive(orientation, (o) => (o === "vertical" ? "vertical" : undefined));

  return $(
    as,
    {
      ...(!isUndef(resolvedRole) ? { role: resolvedRole } : {}),
      ...(!isUndef(ariaOrientation) ? { ariaOrientation } : {}),
      dataOrientation: orientation,
      dataComponent: DATA_COMPONENT_SEPARATOR,
      ...rest,
    } as SeidrElementProps<T>,
    content,
  );
}
