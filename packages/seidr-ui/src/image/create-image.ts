import type { DerivedValue, SeidrChild, SeidrElementTagNameMap } from "@fimbul-works/seidr";
import { ImageFallback, type ImageFallbackProps } from "./image-fallback.js";
import { ImageImg, type ImageImgProps } from "./image-img.js";
import { ImageRoot, type ImageRootProps } from "./image-root.js";
import { type UseImageOptions, type UseImageResult, useImage } from "./use-image.js";

export interface ImageInstance extends UseImageResult {
  /**
   * Pre-bound Image.Root container.
   */
  Root: <T extends keyof SeidrElementTagNameMap = "span">(
    props?: Omit<ImageRootProps<T>, "instance">,
    children?: SeidrChild,
  ) => SeidrElementTagNameMap[T];

  /**
   * Pre-bound Image.Img element.
   */
  Img: <T extends keyof SeidrElementTagNameMap = "img">(
    props?: Omit<ImageImgProps<T>, "instance">,
  ) => DerivedValue<SeidrElementTagNameMap[T] | null>;

  /**
   * Pre-bound Image.Fallback container.
   */
  Fallback: <T extends keyof SeidrElementTagNameMap = "span">(
    props?: Omit<ImageFallbackProps<T>, "instance">,
    children?: SeidrChild,
  ) => DerivedValue<SeidrElementTagNameMap[T] | null>;
}

/**
 * Creates an image state instance with pre-bound compound element helpers.
 */
export function createImage(options: UseImageOptions = {}): ImageInstance {
  const instance = useImage(options);

  return {
    ...instance,
    Root: <T extends keyof SeidrElementTagNameMap = "span">(
      props?: Omit<ImageRootProps<T>, "instance">,
      children?: SeidrChild,
    ) => ImageRoot({ instance, ...props } as ImageRootProps<T>, children),
    Img: <T extends keyof SeidrElementTagNameMap = "img">(props?: Omit<ImageImgProps<T>, "instance">) =>
      ImageImg({ instance, ...props } as ImageImgProps<T>),
    Fallback: <T extends keyof SeidrElementTagNameMap = "span">(
      props?: Omit<ImageFallbackProps<T>, "instance">,
      children?: SeidrChild,
    ) => ImageFallback({ instance, ...props } as ImageFallbackProps<T>, children),
  };
}
