import { isUndef } from "@fimbul-works/hvat";
import {
  $,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_FILE_FIELD, DATA_PART_ITEM_NAME } from "../constants.js";
import { mapReactive } from "../utils/reactive.js";
import type { FileFieldItemNameProps } from "./types.js";
import { resolveChildren } from "./util.js";

/**
 * File name display element.
 */
export function FileFieldItemName<T extends keyof SeidrElementTagNameMap = "span">(
  props: FileFieldItemNameProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "span" as T,
    file,
    instance,
    dataComponent = DATA_COMPONENT_FILE_FIELD,
    children: propsChildren,
    ...rest
  } = props;

  if (!instance) {
    throw new SeidrError("FileFieldItemName requires an instance coordinator");
  }

  if (!file) {
    throw new SeidrError("FileFieldItemName requires a 'file' prop");
  }

  const resolvedChildren = resolveChildren(children, propsChildren);

  return $(
    as,
    {
      dataComponent,
      dataPart: DATA_PART_ITEM_NAME,
      ...rest,
    } as SeidrElementProps<T>,
    isUndef(resolveChildren) ? mapReactive(file, (f) => f?.name ?? "") : resolvedChildren,
  );
}
