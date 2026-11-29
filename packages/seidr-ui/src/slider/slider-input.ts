import { $, mergeStyleProps, onUnmounted, type SeidrElementProps, SeidrError } from "@fimbul-works/seidr";
import { DATA_COMPONENT_SLIDER, DATA_PART_INPUT, VISUALLY_HIDDEN_STYLES } from "../constants.js";
import { combineARIADescribedBy, combineARIALabelledBy, extractARIAProps } from "../utils/aria.js";
import { composeEventHandlers } from "../utils/events.js";
import { combineReactive, mapReactive, toARIABool } from "../utils/reactive.js";
import type { SliderInputProps } from "./types.js";
import { isUndef } from "@fimbul-works/hvat";

/**
 * Visually hidden native HTML input for form integration and accessibility.
 */
export function SliderInput(props: SliderInputProps = {}): HTMLInputElement {
  const {
    instance: slider,
    index = 0,
    id: customId,
    name: customName,
    style: userStyle,
    onchange: userOnChange,
    dataComponent = DATA_COMPONENT_SLIDER,
    dataPart = DATA_PART_INPUT,
    ...rawRest
  } = props;

  if (!slider) {
    throw new SeidrError("SliderInput requires an instance coordinator");
  }

  const [aria, rest] = extractARIAProps(rawRest);

  const inputId = customId ?? slider.generateInputId(index);
  if (index === 0 && !isUndef(customId)) {
    onUnmounted(slider.formControl.registerField(inputId));
  }

  const name = customName ?? mapReactive(slider.name, (n) => (n ? (index === 0 ? n : `${n}[${index}]`) : undefined));

  const handleChange = composeEventHandlers(
    userOnChange,
    (e: Event) => {
      const target = e.target as HTMLInputElement;
      slider.setThumbValue(index, Number.parseFloat(target.value));
      target.value = String(slider.getThumbValue(index));
    },
    { checkDefaultPrevented: true },
  );

  const ariaLabelledBy = combineARIALabelledBy({
    ariaLabelledBy: aria.ariaLabelledBy,
    ariaLabel: aria.ariaLabel,
    internalLabelId: slider.formControl.labelId,
    fieldId: inputId,
  });

  const ariaDescribedBy = combineARIADescribedBy({
    ariaDescribedBy: aria.ariaDescribedBy,
    internalDescribedBy: slider.formControl.ariaDescribedBy,
  });

  const thumbBoundsDeps = [slider.values, slider.minValue, slider.maxValue, slider.step, slider.minStepsBetweenThumbs];

  const min = combineReactive(thumbBoundsDeps, () => String(slider.getThumbMinValue(index)));
  const max = combineReactive(thumbBoundsDeps, () => String(slider.getThumbMaxValue(index)));
  const step = mapReactive(slider.step, String);
  const value = combineReactive([slider.values, slider.minValue], () => String(slider.getThumbValue(index)));

  return $("input", {
    ...rest,
    id: inputId,
    type: "range",
    name,
    tabIndex: mapReactive(slider.isDisabled, (d) => (d ? undefined : -1)),
    min,
    max,
    step,
    value,
    required: slider.isRequired,
    disabled: slider.isDisabled,
    readOnly: slider.isReadOnly,
    ...(!isUndef(aria.ariaLabel) ? { ariaLabel: aria.ariaLabel } : {}),
    ariaLabelledBy,
    ariaDescribedBy,
    ...(!isUndef(aria.ariaErrorMessage) ? { ariaErrorMessage: aria.ariaErrorMessage } : {}),
    ariaOrientation: slider.orientation,
    ariaValueText: slider.getThumbValueLabel(index),
    ariaInvalid: toARIABool(slider.isInvalid),
    ariaRequired: toARIABool(slider.isRequired),
    ariaDisabled: toARIABool(slider.isDisabled),
    ariaReadOnly: toARIABool(slider.isReadOnly),
    onchange: handleChange,
    style: mergeStyleProps(VISUALLY_HIDDEN_STYLES, userStyle),
    ...slider.dataset,
    dataComponent,
    dataPart,
  } as SeidrElementProps<"input">);
}
