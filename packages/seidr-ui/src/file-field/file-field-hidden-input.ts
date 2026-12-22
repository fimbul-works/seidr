import { isUndef } from "@fimbul-works/hvat";
import {
  $,
  composeRefs,
  isRef,
  mergeStyleProps,
  onUnmounted,
  type SeidrElementProps,
  SeidrError,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_FILE_FIELD, DATA_PART_HIDDEN_INPUT, VISUALLY_HIDDEN_STYLES } from "../constants.js";
import { composeEventHandlers } from "../utils/events.js";
import type { FileFieldHiddenInputProps } from "./types.js";

/**
 * Visually hidden native `<input type="file">` element.
 */
export function FileFieldHiddenInput(
  props: FileFieldHiddenInputProps = {} as FileFieldHiddenInputProps,
): HTMLInputElement {
  const {
    as: _as,
    instance,
    dataComponent = DATA_COMPONENT_FILE_FIELD,
    id: customId,
    name: customName,
    ref: userRef,
    onchange: userOnChange,
    style: userStyle,
    ...rest
  } = props;

  if (!instance) {
    throw new SeidrError("FileFieldHiddenInput requires an instance coordinator");
  }

  if (!isUndef(customId)) {
    onUnmounted(instance.formControl.registerField(customId));
  }

  const inputRef = isRef(userRef)
    ? composeRefs<HTMLInputElement>(instance.fileInputRef, userRef)
    : instance.fileInputRef;

  const handleChange = composeEventHandlers(
    userOnChange,
    (e: Event) => {
      if (unwrapValue(instance.isDisabled) || unwrapValue(instance.isReadOnly)) return;

      const target = e.currentTarget as HTMLInputElement;
      const files = Array.from(target.files ?? []);
      instance.processFiles(files);
      target.value = "";
    },
    { checkDefaultPrevented: true },
  );

  return $("input", {
    ref: inputRef,
    type: "file",
    id: customId ?? instance.formControl.fieldId,
    name: customName ?? instance.formControl.name,
    accept: instance.accept,
    multiple: instance.multiple,
    required: instance.isRequired,
    disabled: instance.isDisabled,
    readOnly: instance.isReadOnly,
    tabIndex: -1,
    ariaHidden: "true",
    style: mergeStyleProps(VISUALLY_HIDDEN_STYLES, userStyle),
    dataComponent,
    dataPart: DATA_PART_HIDDEN_INPUT,
    onchange: handleChange,
    ...rest,
  } as SeidrElementProps<"input">);
}
