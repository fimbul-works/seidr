import { isUndef } from "@fimbul-works/hvat";
import {
  createComponent,
  type ReactiveValue,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
} from "@fimbul-works/seidr";
import { createImage } from "./create-image.js";
import type { ImageFallbackProps } from "./image-fallback.js";
import type { ImageImgProps } from "./image-img.js";
import type { ImageRootProps } from "./image-root.js";
import type { UseImageOptions } from "./use-image.js";

export interface ImageOptions<
  T extends keyof SeidrElementTagNameMap = "span",
  F extends keyof SeidrElementTagNameMap = "span",
  I extends keyof SeidrElementTagNameMap = "img",
> extends UseImageOptions {
  /**
   * The HTML element tag name for the root container.
   * @default "span"
   */
  as?: T;

  /**
   * Accessible alternative text description.
   */
  alt?: ReactiveValue<string>;

  /**
   * Content to display while the image is loading or on error.
   */
  fallback?: SeidrChild;

  /**
   * Tag name for the fallback container.
   * @default "span"
   */
  fallbackAs?: F;

  /**
   * Props to apply to the fallback element.
   */
  fallbackProps?: Omit<ImageFallbackProps<F>, "instance">;

  /**
   * Props to apply to the <img> element.
   */
  imgProps?: Omit<ImageImgProps<I>, "instance" | "src"> & { src?: ReactiveValue<string | undefined | null> };
}

export type ImageComponentProps<T extends keyof SeidrElementTagNameMap = "span"> = ImageOptions<T> &
  Omit<SeidrElementProps<T>, "src" | "alt" | "crossOrigin" | "referrerPolicy">;

/**
 * Unified Image component rendering an accessible image with fallback.
 */
export const Image = createComponent(
  <T extends keyof SeidrElementTagNameMap = "span">(
    props: ImageComponentProps<T> = {} as ImageComponentProps<T>,
  ): SeidrElementTagNameMap[T] => {
    const {
      as = "span" as T,
      src,
      alt,
      fallback,
      fallbackAs = "span",
      fallbackProps,
      imgProps,
      fallbackDelay,
      crossOrigin,
      referrerPolicy,
      onLoadingStatusChange,
      ...rest
    } = props;

    const effectiveSrc = src ?? imgProps?.src;
    const effectiveCrossOrigin = imgProps?.crossOrigin ?? crossOrigin;
    const effectiveReferrerPolicy = imgProps?.referrerPolicy ?? referrerPolicy;

    const image = createImage({
      src: effectiveSrc,
      fallbackDelay,
      crossOrigin: effectiveCrossOrigin,
      referrerPolicy: effectiveReferrerPolicy,
      onLoadingStatusChange,
    });

    const hasFallback = !isUndef(fallback) && fallback !== null && fallback !== false;

    return image.Root(
      {
        as,
        ...rest,
      } as Omit<ImageRootProps<T>, "instance">,
      [
        hasFallback && image.Fallback({ as: fallbackAs, ...fallbackProps }, fallback),
        !isUndef(effectiveSrc) &&
          image.Img({
            alt,
            src: effectiveSrc,
            crossOrigin: effectiveCrossOrigin,
            referrerPolicy: effectiveReferrerPolicy,
            ...imgProps,
          }),
      ],
    );
  },
  "Image",
);
