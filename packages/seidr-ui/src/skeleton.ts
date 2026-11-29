import { isNum, isUndef } from "@fimbul-works/hvat";
import {
  $,
  type ARIARole,
  isObservable,
  mergeStyleProps,
  type ReactiveARIAValue,
  type ReactiveValue,
  resolvePropsAndChildren,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_SKELETON } from "./constants.js";
import { extractARIAProp } from "./utils/aria.js";
import { combineReactive, toARIABool, toDataAttr } from "./utils/reactive.js";

export interface SkeletonOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  /**
   * The HTML element tag name to render.
   * @default "div"
   */
  as?: T;
  /**
   * Whether the skeleton is visible.
   * @default true
   */
  visible?: ReactiveValue<boolean>;
  /**
   * Whether the skeleton should animate.
   * @default true
   */
  animate?: ReactiveValue<boolean>;
  /**
   * Width of the skeleton in pixels (if number) or CSS string (e.g. "50%").
   * Defaults to "100%".
   */
  width?: ReactiveValue<number | string>;
  /**
   * Height of the skeleton in pixels (if number) or CSS string (e.g. "2rem").
   * Defaults to "auto".
   */
  height?: ReactiveValue<number | string>;
  /**
   * Whether the skeleton should be circular (sets border-radius to 100% and width to height).
   * @default false
   */
  circle?: ReactiveValue<boolean>;
  /**
   * Roundedness of the skeleton in pixels (if number) or CSS string.
   */
  radius?: ReactiveValue<number | string>;
  /**
   * ARIA role for the skeleton.
   * @default "group"
   */
  role?: ReactiveARIAValue<ARIARole>;
}

export type SkeletonProps<T extends keyof SeidrElementTagNameMap = "div"> = SkeletonOptions<T> &
  Omit<SeidrElementProps<T>, "role" | "animate" | "width" | "height">;

const formatDimension = (val: number | string | undefined, fallback: string): string =>
  isNum(val) ? `${val}px` : (val ?? fallback);

const computeHeight = (c: boolean, w: number | string | undefined, h: number | string | undefined): string => {
  if (!isUndef(h)) return isNum(h) ? `${h}px` : h;
  if (c && !isUndef(w)) return isNum(w) ? `${w}px` : w;
  return "auto";
};

/**
 * Skeleton is a placeholder for content while data is loading.
 */
export function Skeleton<T extends keyof SeidrElementTagNameMap = "div">(
  children?: SeidrChild,
): SeidrElementTagNameMap[T];
export function Skeleton<T extends keyof SeidrElementTagNameMap = "div">(
  props: SkeletonProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T];
export function Skeleton<T extends keyof SeidrElementTagNameMap = "div">(
  propsOrChildren?: SkeletonProps<T> | SeidrChild,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const [props, content] = resolvePropsAndChildren<SkeletonProps<T>>(propsOrChildren, children);
  const {
    as = "div" as T,
    visible = true,
    animate = true,
    width,
    height,
    circle = false,
    radius,
    role = "group",
    style,
    ariaBusy: camelAriaBusy,
    ...rawRest
  } = props;

  const [kebabAriaBusy, rest] = extractARIAProp(rawRest, ["aria-busy"]);
  const ariaBusy = kebabAriaBusy ?? camelAriaBusy ?? toARIABool(visible);

  const hasDynamicCircle = isObservable(circle) || Boolean(circle);

  const resolvedHeight = combineReactive(hasDynamicCircle ? [circle, width, height] : [height], () =>
    computeHeight(Boolean(unwrapValue(circle)), unwrapValue(width), unwrapValue(height)),
  );

  const resolvedWidth = combineReactive(hasDynamicCircle ? [circle, width, height] : [width], () => {
    const c = Boolean(unwrapValue(circle));
    const w = unwrapValue(width);
    return c ? computeHeight(c, w, unwrapValue(height)) : formatDimension(w, "100%");
  });

  const resolvedRadius = combineReactive([circle, radius], () => {
    if (unwrapValue(circle)) return "100%";
    const r = unwrapValue(radius);
    return isNum(r) ? `${r}px` : r;
  });

  return $(
    as,
    {
      role,
      dataComponent: DATA_COMPONENT_SKELETON,
      ...rest,
      ariaBusy,
      dataVisible: toDataAttr(visible),
      dataAnimate: toDataAttr(animate),
      style: mergeStyleProps(
        {
          width: resolvedWidth,
          height: resolvedHeight,
          borderRadius: resolvedRadius,
        },
        style,
      ),
    } as SeidrElementProps<T>,
    content,
  );
}
