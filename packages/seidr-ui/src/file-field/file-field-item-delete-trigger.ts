import {
  $,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_FILE_FIELD, DATA_PART_ITEM_DELETE_TRIGGER } from "../constants.js";
import { composeEventHandlers } from "../utils/events.js";
import { toARIABool } from "../utils/reactive.js";
import type { FileFieldItemDeleteTriggerProps } from "./types.js";
import { resolveChildren } from "./util.js";

/**
 * Button that removes an accepted file from the FileField list.
 */
export function FileFieldItemDeleteTrigger<T extends keyof SeidrElementTagNameMap = "button">(
  props: FileFieldItemDeleteTriggerProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "button" as T,
    file,
    instance,
    dataComponent = DATA_COMPONENT_FILE_FIELD,
    onclick: userOnClick,
    children: propsChildren,
    ...rest
  } = props;

  if (!instance) {
    throw new SeidrError("FileFieldItemDeleteTrigger requires an instance coordinator");
  }

  if (!file) {
    throw new SeidrError("FileFieldItemDeleteTrigger requires a 'file' prop");
  }

  const handleClick = composeEventHandlers(
    userOnClick,
    () => {
      const targetFile = unwrapValue(file);
      if (targetFile) {
        instance.removeFile(targetFile);
      }
    },
    { checkDefaultPrevented: true },
  );

  const isButton = as === "button";

  return $(
    as,
    {
      type: isButton ? "button" : undefined,
      role: isButton ? undefined : "button",
      disabled: isButton ? instance.isDisabled : undefined,
      ariaDisabled: isButton ? undefined : toARIABool(instance.isDisabled),
      dataComponent,
      dataPart: DATA_PART_ITEM_DELETE_TRIGGER,
      onclick: handleClick,
      ...rest,
    } as SeidrElementProps<T>,
    resolveChildren(children, propsChildren),
  );
}
