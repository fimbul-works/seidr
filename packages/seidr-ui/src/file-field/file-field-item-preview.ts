import {
  $,
  type DerivedValue,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  Show,
  unwrapValue,
  wrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_FILE_FIELD, DATA_PART_ITEM_PREVIEW } from "../constants.js";
import { combineReactive } from "../utils/reactive.js";
import type { FileFieldItemPreviewProps } from "./types.js";
import { resolveChildren } from "./util.js";

/**
 * Conditionally renders content if the file matches a specified MIME type pattern.
 */
export function FileFieldItemPreview<T extends keyof SeidrElementTagNameMap = "div">(
  props: FileFieldItemPreviewProps<T>,
  children?: SeidrChild,
): DerivedValue<SeidrElementTagNameMap[T] | null> {
  const {
    as = "div" as T,
    file,
    type = ".*",
    instance,
    dataComponent = DATA_COMPONENT_FILE_FIELD,
    children: propsChildren,
    ...rest
  } = props;

  if (!instance) {
    throw new SeidrError("FileFieldItemPreview requires an instance coordinator");
  }

  if (!file) {
    throw new SeidrError("FileFieldItemPreview requires a 'file' prop");
  }

  const resolvedChildren = resolveChildren(children, propsChildren);

  const isMatched = wrapValue(
    combineReactive<boolean>([file, type], () => {
      const f = unwrapValue(file);
      if (!f) return false;
      return Boolean(f.type.match(unwrapValue(type)));
    }),
  );

  const renderEl = () =>
    $(
      as,
      {
        dataComponent,
        dataPart: DATA_PART_ITEM_PREVIEW,
        ...rest,
      } as SeidrElementProps<T>,
      resolvedChildren,
    );

  return Show(isMatched, renderEl) as DerivedValue<SeidrElementTagNameMap[T] | null>;
}
