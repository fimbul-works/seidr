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
import { DATA_COMPONENT_CHECKBOX, DATA_PART_INPUT, VISUALLY_HIDDEN_STYLES } from "../constants.js";
import { combineARIADescribedBy, combineARIALabelledBy, extractARIAProps } from "../utils/aria.js";
import { composeEventHandlers } from "../utils/events.js";
import type { UseCheckboxResult } from "./types.js";

export interface CheckboxInputProps extends SeidrElementProps<"input"> {
  /**
   * Explicit checkbox instance providing reactive state.
   */
  instance?: UseCheckboxResult;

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
 * Ensures full WAI-ARIA and native HTML form submission compatibility.
 */
export function CheckboxInput(props: CheckboxInputProps = {}): HTMLInputElement {
  const {
    instance: cb,
    id: customId,
    ref: userRef,
    style,
    onchange,
    onfocus,
    onblur,
    dataComponent = DATA_COMPONENT_CHECKBOX,
    dataPart = DATA_PART_INPUT,
    ...rawRest
  } = props;

  if (!cb) {
    throw new SeidrError("CheckboxInput requires an instance coordinator");
  }

  if (!isUndef(customId)) {
    onUnmounted(cb.formControl.registerField(customId));
  }

  const [ariaProps, rest] = extractARIAProps(rawRest);

  const ariaLabelledBy = combineARIALabelledBy({
    ariaLabelledBy: ariaProps.ariaLabelledBy,
    ariaLabel: ariaProps.ariaLabel,
    internalLabelId: cb.formControl.ariaLabelledBy,
    fieldId: cb.formControl.fieldId,
  });

  const ariaDescribedBy = combineARIADescribedBy({
    ariaDescribedBy: ariaProps.ariaDescribedBy,
    internalDescribedBy: cb.formControl.ariaDescribedBy,
  });

  const inputRef = isRef(userRef) ? composeRefs(cb.inputRef, userRef) : cb.inputRef;
  const mergedStyle = mergeStyleProps(VISUALLY_HIDDEN_STYLES, style);

  const handleChange = composeEventHandlers<Event>(
    onchange,
    (e) => {
      const target = e.target as HTMLInputElement;
      cb.setChecked(target.checked);

      // Keep DOM input synchronized with guarded or controlled state
      target.checked = cb.checked();
      target.indeterminate = cb.isIndeterminate();
    },
    { checkDefaultPrevented: true },
  );

  const handleFocus = composeEventHandlers<FocusEvent>(onfocus, () => {
    cb.isFocused(true);
  });

  const handleBlur = composeEventHandlers<FocusEvent>(onblur, () => {
    cb.isFocused(false);
  });

  return $("input", {
    ...cb.fieldProps,
    dataComponent,
    dataPart,
    ...rest,
    id: cb.formControl.fieldId,
    ...(!isUndef(ariaProps.ariaLabel) ? { ariaLabel: ariaProps.ariaLabel } : {}),
    ...(!isUndef(ariaProps.ariaErrorMessage) ? { ariaErrorMessage: ariaProps.ariaErrorMessage } : {}),
    ariaLabelledBy,
    ariaDescribedBy,
    ref: inputRef,
    style: mergedStyle,
    onchange: handleChange,
    onfocus: handleFocus,
    onblur: handleBlur,
  } as SeidrElementProps<"input">);
}
