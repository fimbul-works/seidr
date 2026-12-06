import { isUndef } from "@fimbul-works/hvat";
import {
  $,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_FILE_FIELD, DATA_PART_ITEM_SIZE } from "../constants.js";
import { combineReactive } from "../utils/reactive.js";
import type { FileFieldItemSizeProps } from "./types.js";
import { formatBytes, resolveChildren } from "./util.js";

/**
 * File size display element formatted with localized units.
 */
export function FileFieldItemSize<T extends keyof SeidrElementTagNameMap = "span">(
  props: FileFieldItemSizeProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "span" as T,
    file,
    precision = 2,
    instance,
    dataComponent = DATA_COMPONENT_FILE_FIELD,
    children: propsChildren,
    ...rest
  } = props;

  if (!instance) {
    throw new SeidrError("FileFieldItemSize requires an instance coordinator");
  }

  if (!file) {
    throw new SeidrError("FileFieldItemSize requires a 'file' prop");
  }

  const resolvedChildren = resolveChildren(children, propsChildren);

  const formattedSize = combineReactive([file, precision], () => {
    const rawFile = unwrapValue(file);
    return rawFile ? formatBytes(rawFile.size, unwrapValue(precision), instance.translations) : "";
  });

  return $(
    as,
    {
      dataComponent,
      dataPart: DATA_PART_ITEM_SIZE,
      ...rest,
    } as SeidrElementProps<T>,
    isUndef(resolvedChildren) ? formattedSize : resolvedChildren,
  );
}
