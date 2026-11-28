import {
  $,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_FILE_FIELD, DATA_PART_ITEM } from "../constants.js";
import type { FileFieldItemProps } from "./types.js";
import { resolveChildren } from "./util.js";

/**
 * Individual file row representation (role="listitem").
 */
export function FileFieldItem<T extends keyof SeidrElementTagNameMap = "li">(
  props: FileFieldItemProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "li" as T,
    file,
    instance,
    dataComponent = DATA_COMPONENT_FILE_FIELD,
    children: propsChildren,
    ...rest
  } = props;

  if (!instance) {
    throw new SeidrError("FileFieldItem requires an instance coordinator");
  }

  if (!file) {
    throw new SeidrError("FileFieldItem requires a 'file' prop");
  }

  return $(
    as,
    {
      role: "listitem",
      dataComponent,
      dataPart: DATA_PART_ITEM,
      ...rest,
    } as SeidrElementProps<T>,
    resolveChildren(children, propsChildren),
  );
}
