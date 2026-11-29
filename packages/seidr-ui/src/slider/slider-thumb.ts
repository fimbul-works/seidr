import {
  $,
  isObservable,
  mergeStyleProps,
  type ReactiveStyleDeclaration,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_SLIDER, DATA_PART_THUMB } from "../constants.js";
import { combineARIADescribedBy, combineARIALabelledBy, extractARIAProps } from "../utils/aria.js";
import { composeEventHandlers } from "../utils/events.js";
import { combineReactive, mapReactive, toARIABool, toDataAttr } from "../utils/reactive.js";
import type { SliderThumbProps } from "./types.js";
import { isUndef } from "@fimbul-works/hvat";

/**
 * Draggable handle element representing a value on the slider (role="slider").
 */
export function SliderThumb<T extends keyof SeidrElementTagNameMap = "span">(
  props: SliderThumbProps<T> = {},
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "span" as T,
    instance: slider,
    index = 0,
    id: customId,
    style: userStyle,
    onpointerdown: userOnPointerDown,
    onkeydown: userOnKeyDown,
    onfocus: userOnFocus,
    onblur: userOnBlur,
    dataComponent = DATA_COMPONENT_SLIDER,
    dataPart = DATA_PART_THUMB,
    ...rawRest
  } = props;

  if (!slider) {
    throw new SeidrError("SliderThumb requires an instance coordinator");
  }

  const [aria, rest] = extractARIAProps(rawRest);

  const thumbId = customId ?? slider.generateThumbId(index);
  const percent = slider.getThumbPercent(index);

  const handlePointerDown = composeEventHandlers(
    userOnPointerDown,
    (e: PointerEvent) => {
      slider.handleThumbPointerDown(index, e);
    },
    { checkDefaultPrevented: true },
  );

  const handleKeyDown = composeEventHandlers(
    userOnKeyDown,
    (e: KeyboardEvent) => {
      slider.handleThumbKeyDown(index, e);
    },
    { checkDefaultPrevented: true },
  );

  const handleFocus = composeEventHandlers(userOnFocus, () => {
    slider.focusedThumb(index);
  });

  const handleBlur = composeEventHandlers(userOnBlur, () => {
    if (slider.focusedThumb() === index) {
      slider.focusedThumb(undefined);
    }
  });

  let baseStyle: ReactiveStyleDeclaration;

  if (isObservable(slider.orientation)) {
    baseStyle = {
      position: "absolute",
      touchAction: "none",
      bottom: combineReactive([slider.orientation, percent], () =>
        unwrapValue(slider.orientation) === "vertical" ? `${percent() * 100}%` : "",
      ),
      left: combineReactive([slider.orientation, percent], () =>
        unwrapValue(slider.orientation) === "vertical" ? "50%" : `${percent() * 100}%`,
      ),
      top: mapReactive(slider.orientation, (o) => (o === "vertical" ? "" : "50%")),
      transform: mapReactive(slider.orientation, (o) =>
        o === "vertical" ? "translate(-50%, 50%)" : "translate(-50%, -50%)",
      ),
    };
  } else if (unwrapValue(slider.orientation) === "vertical") {
    baseStyle = {
      position: "absolute",
      touchAction: "none",
      bottom: percent.as((p) => `${p * 100}%`),
      left: "50%",
      transform: "translate(-50%, 50%)",
    };
  } else {
    baseStyle = {
      position: "absolute",
      touchAction: "none",
      left: percent.as((p) => `${p * 100}%`),
      top: "50%",
      transform: "translate(-50%, -50%)",
    };
  }

  const ariaLabelledBy = combineARIALabelledBy({
    ariaLabelledBy: aria.ariaLabelledBy,
    ariaLabel: aria.ariaLabel,
    internalLabelId: slider.formControl.labelId,
    fieldId: thumbId,
  });

  const ariaDescribedBy = combineARIADescribedBy({
    ariaDescribedBy: aria.ariaDescribedBy,
    internalDescribedBy: slider.formControl.ariaDescribedBy,
  });

  const thumbBoundsDeps = [slider.values, slider.minValue, slider.maxValue, slider.step, slider.minStepsBetweenThumbs];

  const ariaValueMin = combineReactive(thumbBoundsDeps, () => slider.getThumbMinValue(index));
  const ariaValueMax = combineReactive(thumbBoundsDeps, () => slider.getThumbMaxValue(index));
  const ariaValueNow = combineReactive([slider.values, slider.minValue], () => slider.getThumbValue(index));

  return $(
    as,
    {
      ...rest,
      id: thumbId,
      role: "slider",
      tabIndex: mapReactive(slider.isDisabled, (d) => (d ? undefined : 0)),
      ...(!isUndef(aria.ariaLabel) ? { ariaLabel: aria.ariaLabel } : {}),
      ariaLabelledBy,
      ariaDescribedBy,
      ...(!isUndef(aria.ariaErrorMessage) ? { ariaErrorMessage: aria.ariaErrorMessage } : {}),
      ariaValueMin,
      ariaValueMax,
      ariaValueNow,
      ariaValueText: slider.getThumbValueLabel(index),
      ariaOrientation: slider.orientation,
      ariaDisabled: toARIABool(slider.isDisabled),
      ariaReadOnly: toARIABool(slider.isReadOnly),
      ariaRequired: toARIABool(slider.isRequired),
      ariaInvalid: toARIABool(slider.isInvalid),
      onpointerdown: handlePointerDown,
      onkeydown: handleKeyDown,
      onfocus: handleFocus,
      onblur: handleBlur,
      style: mergeStyleProps(baseStyle, userStyle),
      ...slider.dataset,
      dataDragging: toDataAttr(slider.isThumbDragging(index)),
      dataComponent,
      dataPart,
    } as SeidrElementProps<T>,
    children,
  );
}
