import {
  $,
  isObservable,
  onUnmounted,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_LISTBOX, DATA_PART_ITEM_DESCRIPTION } from "../constants.js";
import { deriveId } from "../utils/reactive.js";
import type { ListboxItemDescriptionProps } from "./types.js";

/**
 * An accessible secondary description element within a listbox item option.
 */
export function ListboxItemDescription<T extends keyof SeidrElementTagNameMap = "div">(
  props: ListboxItemDescriptionProps<T> = {} as ListboxItemDescriptionProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const { as = "div" as T, instance: item, id: customId, dataComponent = DATA_COMPONENT_LISTBOX, ...rest } = props;

  if (!item) {
    throw new SeidrError("ListboxItemDescription requires an item instance");
  }

  const id = customId ?? deriveId(item.id, "description");

  if (isObservable<string>(id)) {
    let unregister: (() => void) | undefined;
    const unbind = id.bind((currentId) => {
      unregister?.();
      unregister = item.registerDescriptionId(currentId);
    });
    onUnmounted(() => {
      unbind();
      unregister?.();
    });
  } else {
    onUnmounted(item.registerDescriptionId(id));
  }

  return $(
    as,
    {
      id,
      dataComponent,
      dataPart: DATA_PART_ITEM_DESCRIPTION,
      ...item.dataset,
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
