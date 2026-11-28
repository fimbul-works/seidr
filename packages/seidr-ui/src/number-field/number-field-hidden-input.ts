import {
  $,
  composeRefs,
  isRef,
  mergeStyleProps,
  onUnmounted,
  type Ref,
  type SeidrElementProps,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_NUMBER_FIELD, DATA_PART_HIDDEN_INPUT, VISUALLY_HIDDEN_STYLES } from "../constants.js";
import { mapReactive } from "../utils/reactive.js";
import type { NumberFieldHiddenInputProps } from "./types.js";

/**
 * NumberFieldHiddenInput is a visually hidden input that holds the raw unformatted numeric value
 * for native HTML form submissions and autofill.
 */
export function NumberFieldHiddenInput(props: NumberFieldHiddenInputProps = {}): HTMLInputElement {
  const {
    instance: nf,
    style,
    ref: userRef,
    dataComponent = DATA_COMPONENT_NUMBER_FIELD,
    dataPart = DATA_PART_HIDDEN_INPUT,
    ...rest
  } = props;

  if (!nf) {
    throw new SeidrError("NumberFieldHiddenInput requires an instance coordinator");
  }

  const mergedStyle = mergeStyleProps(VISUALLY_HIDDEN_STYLES, style);
  let effectiveRef: Ref<HTMLInputElement> = nf.hiddenInputRef;
  if (isRef<HTMLInputElement>(userRef)) {
    effectiveRef = composeRefs<HTMLInputElement>(nf.hiddenInputRef, userRef);
    onUnmounted(() => {
      nf.hiddenInputRef(null);
      userRef(null);
    });
  }

  return $("input", {
    ...rest,
    type: "text",
    tabIndex: -1,
    ariaHidden: "true",
    ref: effectiveRef,
    style: mergedStyle,
    name: nf.formControl.name,
    value: mapReactive(nf.rawValue, (r) => (!Number.isNaN(r) ? String(r) : "")),
    disabled: nf.formControl.isDisabled,
    readOnly: nf.formControl.isReadOnly,
    required: nf.formControl.isRequired,
    dataComponent,
    dataPart,
  } as SeidrElementProps<"input">);
}
