import {
  $,
  createValue,
  type DerivedValue,
  isClient,
  isObservable,
  onUnmounted,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  Show,
  unwrapValue,
  wrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_FILE_FIELD, DATA_PART_ITEM_PREVIEW_IMAGE } from "../constants.js";
import { mapReactive } from "../utils/reactive.js";
import type { FileFieldItemPreviewImageProps } from "./types.js";

/**
 * Thumbnail image preview for image files, managing URL.createObjectURL lifecycle cleanly with onUnmounted.
 * Renders nothing (`null`) for non-image files.
 */
export function FileFieldItemPreviewImage(
  props: FileFieldItemPreviewImageProps,
): DerivedValue<SeidrElementTagNameMap["img"] | null> {
  const { as = "img", file, alt: userAlt, instance, dataComponent = DATA_COMPONENT_FILE_FIELD, ...rest } = props;

  if (!instance) {
    throw new SeidrError("FileFieldItemPreviewImage requires an instance coordinator");
  }

  if (!file) {
    throw new SeidrError("FileFieldItemPreviewImage requires a 'file' prop");
  }

  const isImage = wrapValue(mapReactive<File, boolean>(file, (f) => Boolean(f?.type.startsWith("image/"))));
  const defaultAlt = mapReactive<File, string>(file, (f) => f?.name ?? "File preview");

  return Show(isImage, () => {
    const urlValue = createValue<string>("", { hydrate: false });

    if (isClient()) {
      let activeUrl = "";

      const updateUrl = (f: File | null | undefined) => {
        if (activeUrl) {
          URL.revokeObjectURL(activeUrl);
          activeUrl = "";
        }
        if (f?.type.startsWith("image/")) {
          activeUrl = URL.createObjectURL(f);
          urlValue(activeUrl);
        } else {
          urlValue("");
        }
      };

      updateUrl(unwrapValue(file));

      if (isObservable<File>(file)) {
        file.watch((f) => {
          updateUrl(f);
        });
      }

      onUnmounted(() => {
        if (activeUrl) {
          URL.revokeObjectURL(activeUrl);
          activeUrl = "";
        }
      });
    }

    return $(as, {
      src: urlValue,
      alt: userAlt ?? defaultAlt,
      dataComponent,
      dataPart: DATA_PART_ITEM_PREVIEW_IMAGE,
      ...rest,
    } as SeidrElementProps<"img">);
  }) as DerivedValue<SeidrElementTagNameMap["img"] | null>;
}
