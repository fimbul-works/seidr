import {
  $,
  type ARIAProps,
  type ARIARole,
  type ReactiveARIAValue,
  type ReactiveValue,
  resolvePropsAndChildren,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_BADGE } from "./constants.js";
import { extractARIAProp } from "./utils/aria.js";
import { isUndef } from "@fimbul-works/hvat";

export interface BadgeOptions<T extends keyof SeidrElementTagNameMap = "span"> {
  /**
   * The HTML element tag name to render.
   * @default "span"
   */
  as?: T;
  /**
   * Accessible text description of the badge (sets aria-label), especially useful when children are icons or non-text.
   */
  textValue?: ReactiveValue<string>;
  /**
   * Accessible aria-label for the badge element.
   */
  ariaLabel?: ARIAProps["ariaLabel"];
  /**
   * ARIA role for the badge element.
   */
  role?: ReactiveARIAValue<ARIARole>;
}

export type BadgeProps<T extends keyof SeidrElementTagNameMap = "span"> = BadgeOptions<T> &
  Omit<SeidrElementProps<T>, "role" | "ariaLabel">;

/**
 * Badge generates a small badge element, useful for status, counts, or categories.
 */
export function Badge<T extends keyof SeidrElementTagNameMap = "span">(
  children?: SeidrChild,
): SeidrElementTagNameMap[T];
export function Badge<T extends keyof SeidrElementTagNameMap = "span">(
  props: BadgeProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T];
export function Badge<T extends keyof SeidrElementTagNameMap = "span">(
  propsOrChildren?: BadgeProps<T> | SeidrChild,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const [props, content] = resolvePropsAndChildren<BadgeProps<T>>(propsOrChildren, children);
  const { as = "span" as T, role, textValue, ariaLabel, ...rawRest } = props;
  const [ariaLabelKebab, rest] = extractARIAProp(rawRest, ["aria-label"]);
  const resolvedARIALabel = ariaLabelKebab ?? ariaLabel ?? textValue;

  return $(
    as,
    {
      ...(!isUndef(role) ? { role } : {}),
      ...(!isUndef(resolvedARIALabel) ? { ariaLabel: resolvedARIALabel } : {}),
      dataComponent: DATA_COMPONENT_BADGE,
      ...rest,
    } as SeidrElementProps<T>,
    content,
  );
}
