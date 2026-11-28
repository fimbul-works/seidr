import { $, isRef, mergeStyleProps, type SeidrElementProps, SeidrError } from "@fimbul-works/seidr";
import { DATA_COMPONENT_TIME_FIELD, DATA_PART_HIDDEN_INPUT, VISUALLY_HIDDEN_STYLES } from "../constants.js";
import { composeEventHandlers } from "../utils/events.js";
import type { TimeFieldHiddenInputProps } from "./types.js";
import { parseTime } from "./util.js";

/**
 * Visually hidden native `<input type="text">` element that holds the formatted time for form submission.
 */
export function TimeFieldHiddenInput(
  props: TimeFieldHiddenInputProps = {} as TimeFieldHiddenInputProps,
): HTMLInputElement {
  const {
    instance,
    dataComponent = DATA_COMPONENT_TIME_FIELD,
    ref: userRef,
    onchange: userOnChange,
    style: userStyle,
    ...rest
  } = props;

  if (!instance) {
    throw new SeidrError("TimeFieldHiddenInput requires an instance coordinator");
  }

  const handleChange = composeEventHandlers(
    userOnChange,
    (e: Event) => {
      if (instance.isDisabled() || instance.isReadOnly()) return;

      const target = e.currentTarget as HTMLInputElement;
      const parsed = parseTime(target.value);
      instance.setValue(parsed);
    },
    { checkDefaultPrevented: true },
  );

  return $("input", {
    ...(isRef(userRef) ? { ref: userRef } : {}),
    type: "text",
    name: instance.formControl.name,
    value: instance.formattedValue,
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
