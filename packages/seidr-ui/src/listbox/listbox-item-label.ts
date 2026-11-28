import {
  $,
  isObservable,
  onUnmounted,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_LISTBOX, DATA_PART_ITEM_LABEL } from "../constants.js";
import { deriveId } from "../utils/reactive.js";
import type { ListboxItemLabelProps } from "./types.js";

/**
 * An accessible label element within a listbox item option.
 */
export function ListboxItemLabel<T extends keyof SeidrElementTagNameMap = "div">(
  props: ListboxItemLabelProps<T> = {} as ListboxItemLabelProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const { as = "div" as T, instance: item, id: customId, dataComponent = DATA_COMPONENT_LISTBOX, ...rest } = props;

  if (!item) {
    throw new SeidrError("ListboxItemLabel requires an item instance");
  }

  const id = customId ?? deriveId(item.id, "label");

  if (isObservable<string>(id)) {
    let unregister: (() => void) | undefined;
    const unbind = id.bind((currentId) => {
      unregister?.();
      unregister = item.registerLabelId(currentId);
    });
    onUnmounted(() => {
      unbind();
      unregister?.();
    });
  } else {
    onUnmounted(item.registerLabelId(id));
  }

  return $(
    as,
    {
      id,
      dataComponent,
      dataPart: DATA_PART_ITEM_LABEL,
      ...item.dataset,
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
