import {
  $,
  getComponentScope,
  onUnmounted,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_DIALOG, DATA_PART_TITLE } from "../constants.js";
import { deriveId } from "../utils/reactive.js";
import type { DialogTitleProps } from "./types.js";

/**
 * Accessible title heading for the Dialog.
 */
export function DialogTitle<T extends keyof SeidrElementTagNameMap = "h2">(
  props: DialogTitleProps<T> = {} as DialogTitleProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const { as = "h2" as T, instance: dialog, id: customId, dataComponent = DATA_COMPONENT_DIALOG, ...rest } = props;

  if (!dialog) {
    throw new SeidrError("DialogTitle requires an instance coordinator");
  }

  const id = customId ?? deriveId(dialog.id, "title");
  const unregister = dialog.registerTitleId(id);
  if (getComponentScope()) {
    onUnmounted(unregister);
  }

  return $(
    as,
    {
      id,
      dataComponent,
      dataPart: DATA_PART_TITLE,
      ...dialog.dataset,
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
