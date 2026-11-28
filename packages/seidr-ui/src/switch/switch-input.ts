import { isUndef } from "@fimbul-works/hvat";
import {
  $,
  composeRefs,
  isRef,
  mergeStyleProps,
  onUnmounted,
  type SeidrElementProps,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_SWITCH, DATA_PART_INPUT, VISUALLY_HIDDEN_STYLES } from "../constants.js";
import { combineARIADescribedBy, combineARIALabelledBy, extractARIAProps } from "../utils/aria.js";
import { composeEventHandlers } from "../utils/events.js";
import type { UseSwitchResult } from "./types.js";

export interface SwitchInputProps extends SeidrElementProps<"input"> {
  /**
   * Explicit switch instance providing reactive state.
   */
  instance?: UseSwitchResult;

  /**
   * Component identifier override for delegating components.
   */
  dataComponent?: string;

  /**
   * Part identifier override.
   */
  dataPart?: string;
}

/**
 * The native HTML checkbox input that is visually hidden.
 * Ensures full WAI-ARIA switch compliance and HTML form submission compatibility.
 */
export function SwitchInput(props: SwitchInputProps = {}): HTMLInputElement {
  const {
    instance: sw,
    id: customId,
    ref: userRef,
    style,
    onchange,
    onfocus,
    onblur,
    dataComponent = DATA_COMPONENT_SWITCH,
    dataPart = DATA_PART_INPUT,
    ...rawRest
  } = props;

  if (!sw) {
    throw new SeidrError("SwitchInput requires an instance coordinator");
  }

  if (!isUndef(customId)) {
    onUnmounted(sw.formControl.registerField(customId));
  }

  const [ariaProps, rest] = extractARIAProps(rawRest);

  const ariaLabelledBy = combineARIALabelledBy({
    ariaLabelledBy: ariaProps.ariaLabelledBy,
    ariaLabel: ariaProps.ariaLabel,
    internalLabelId: sw.formControl.ariaLabelledBy,
    fieldId: sw.formControl.fieldId,
  });

  const ariaDescribedBy = combineARIADescribedBy({
    ariaDescribedBy: ariaProps.ariaDescribedBy,
    internalDescribedBy: sw.formControl.ariaDescribedBy,
  });

  const inputRef = isRef(userRef) ? composeRefs(sw.inputRef, userRef) : sw.inputRef;

  const handleChange = composeEventHandlers<Event>(
    onchange,
    (e) => {
      const target = e.target as HTMLInputElement;
      sw.setChecked(target.checked);

      // Keep DOM input synchronized with guarded or controlled state
      target.checked = sw.checked();
    },
    { checkDefaultPrevented: true },
  );

  const handleFocus = composeEventHandlers<FocusEvent>(onfocus, () => {
    sw.isFocused(true);
  });

  const handleBlur = composeEventHandlers<FocusEvent>(onblur, () => {
    sw.isFocused(false);
  });

  return $("input", {
    ...sw.fieldProps,
    dataComponent,
    dataPart,
    ...rest,
    id: sw.formControl.fieldId,
    ...(!isUndef(ariaProps.ariaLabel) ? { ariaLabel: ariaProps.ariaLabel } : {}),
    ...(!isUndef(ariaProps.ariaErrorMessage) ? { ariaErrorMessage: ariaProps.ariaErrorMessage } : {}),
    ariaLabelledBy,
    ariaDescribedBy,
    ref: inputRef,
    style: mergeStyleProps(VISUALLY_HIDDEN_STYLES, style),
    onchange: handleChange,
    onfocus: handleFocus,
    onblur: handleBlur,
  } as SeidrElementProps<"input">);
}
