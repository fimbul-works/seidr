import {
  $,
  getComponentScope,
  onUnmounted,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_DIALOG, DATA_PART_DESCRIPTION } from "../constants.js";
import { deriveId } from "../utils/reactive.js";
import type { DialogDescriptionProps } from "./types.js";

/**
 * Accessible description paragraph for the Dialog.
 */
export function DialogDescription<T extends keyof SeidrElementTagNameMap = "p">(
  props: DialogDescriptionProps<T> = {} as DialogDescriptionProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const { as = "p" as T, instance: dialog, id: customId, dataComponent = DATA_COMPONENT_DIALOG, ...rest } = props;

  if (!dialog) {
    throw new SeidrError("DialogDescription requires an instance coordinator");
  }

  const id = customId ?? deriveId(dialog.id, "description");
  const unregister = dialog.registerDescriptionId(id);
  if (getComponentScope()) {
    onUnmounted(unregister);
  }

  return $(
    as,
    {
      id,
      dataComponent,
      dataPart: DATA_PART_DESCRIPTION,
      ...dialog.dataset,
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
