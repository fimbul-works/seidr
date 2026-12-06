import {
  $,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_FILE_FIELD, DATA_PART_TRIGGER } from "../constants.js";
import { composeEventHandlers } from "../utils/events.js";
import { toARIABool } from "../utils/reactive.js";
import type { FileFieldTriggerProps } from "./types.js";
import { resolveChildren } from "./util.js";

/**
 * Button that explicitly triggers the native file selection dialog.
 */
export function FileFieldTrigger<T extends keyof SeidrElementTagNameMap = "button">(
  props: FileFieldTriggerProps<T> = {} as FileFieldTriggerProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "button" as T,
    instance,
    dataComponent = DATA_COMPONENT_FILE_FIELD,
    onclick: userOnClick,
    children: propsChildren,
    ...rest
  } = props;

  if (!instance) {
    throw new SeidrError("FileFieldTrigger requires an instance coordinator");
  }

  const handleClick = composeEventHandlers(
    userOnClick,
    (e: MouseEvent) => {
      const dropzone = instance.dropzoneRef();
      if (dropzone?.contains(e.currentTarget as Node)) {
        e.stopPropagation();
      }

      instance.openFilePicker();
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
      ...instance.formControl.dataset,
      dataComponent,
      dataPart: DATA_PART_TRIGGER,
      onclick: handleClick,
      ...rest,
    } as SeidrElementProps<T>,
    resolveChildren(children, propsChildren),
  );
}
