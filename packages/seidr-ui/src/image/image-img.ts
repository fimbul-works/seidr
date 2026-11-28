import { isUndef } from "@fimbul-works/hvat";
import {
  $,
  type DerivedValue,
  type ObservableValue,
  type ReactiveValue,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  Show,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_IMAGE, DATA_PART_IMAGE } from "../constants.js";
import { mapReactive } from "../utils/reactive.js";
import type { UseImageResult } from "./use-image.js";

export interface ImageImgOptions<T extends keyof SeidrElementTagNameMap = "img"> {
  /**
   * The image URL to load.
   */
  src?: ReactiveValue<string | undefined | null>;

  /**
   * The HTML element tag name to render.
   * @default "img"
   */
  as?: T;

  /**
   * Bound Image instance providing reactive loading status.
   */
  instance?: UseImageResult;

  /**
   * Direct reactive condition controlling whether the image element is mounted.
   */
  isLoaded?: ObservableValue<boolean>;

  /**
   * Accessible alternative text description.
   */
  alt?: ReactiveValue<string>;

  /**
   * CORS settings attribute.
   */
  crossOrigin?: ReactiveValue<"anonymous" | "use-credentials" | "">;

  /**
   * Referrer policy attribute.
   */
  referrerPolicy?: ReactiveValue<ReferrerPolicy>;
}

export type ImageImgProps<T extends keyof SeidrElementTagNameMap = "img"> = ImageImgOptions<T> &
  Omit<SeidrElementProps<T>, "src" | "alt" | "crossOrigin" | "referrerPolicy">;

/**
 * Image.Img renders an image element once it has successfully loaded.
 */
export function ImageImg<T extends keyof SeidrElementTagNameMap = "img">(
  props: ImageImgProps<T>,
): DerivedValue<SeidrElementTagNameMap[T] | null> {
  const { as = "img" as T, instance, isLoaded, src, alt, crossOrigin, referrerPolicy, ...rest } = props;

  if (!instance) {
    throw new SeidrError("ImageImg requires an instance coordinator");
  }

  const condition = isLoaded ?? instance.isLoaded;
  const effectiveSrc = src ?? instance.src;
  const effectiveCrossOrigin = crossOrigin ?? instance.crossOrigin;
  const effectiveReferrerPolicy = referrerPolicy ?? instance.referrerPolicy;

  const elementProps = {
    dataComponent: DATA_COMPONENT_IMAGE,
    dataPart: DATA_PART_IMAGE,
    ...rest,
    ...(!isUndef(effectiveSrc) ? { src: mapReactive(effectiveSrc, (s) => s ?? undefined) } : {}),
    ...(!isUndef(alt) ? { alt } : {}),
    ...(!isUndef(effectiveCrossOrigin) ? { crossOrigin: effectiveCrossOrigin } : {}),
    ...(!isUndef(effectiveReferrerPolicy) ? { referrerPolicy: effectiveReferrerPolicy } : {}),
  } as SeidrElementProps<T>;

  const renderEl = () => $(as, elementProps);

  return Show(condition, renderEl) as DerivedValue<SeidrElementTagNameMap[T] | null>;
}
