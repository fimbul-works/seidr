import { isUndef } from "@fimbul-works/hvat";
import { createComponent, List, type SeidrChild, type SeidrElementTagNameMap, wrapValue } from "@fimbul-works/seidr";
import { createTimeField } from "./create-time-field.js";
import type { TimeFieldProps, TimeFieldRootProps } from "./types.js";

/**
 * All-in-One Tier 1 TimeField component.
 * Provides an accessible time input using segmented tokens (hours, minutes, seconds, AM/PM)
 * with keyboard stepping, spinbutton accessibility, and native form integration.
 */
export const TimeField = createComponent(
  <T extends keyof SeidrElementTagNameMap = "div">(
    props: TimeFieldProps<T> = {} as TimeFieldProps<T>,
  ): SeidrElementTagNameMap[T] => {
    const {
      as = "div" as T,
      // UseFormControlOptions
      id,
      name,
      validationState,
      required,
      disabled,
      readOnly,
      fieldId,
      // UseTimeFieldOptions
      value,
      defaultValue,
      onChange,
      hourCycle,
      granularity,
      forceLeadingZeros,
      placeholder,
      min,
      max,
      translations,
      // Tier-1 slots & prop bags
      label,
      description,
      errorMessage,
      rootProps,
      labelProps,
      inputProps,
      hiddenInputProps,
      descriptionProps,
      errorMessageProps,
      ...rest
    } = props;

    const timeField = createTimeField({
      id,
      name,
      validationState,
      required,
      disabled,
      readOnly,
      fieldId,
      value,
      defaultValue,
      onChange,
      hourCycle,
      granularity,
      forceLeadingZeros,
      placeholder,
      min,
      max,
      translations,
    });

    const content: (SeidrChild | undefined)[] = [];

    if (!isUndef(label)) {
      content.push(timeField.Label(labelProps, label));
    }

    const segmentItems = List(
      wrapValue(timeField.segments),
      (seg) => seg,
      (segVal) => {
        const seg = segVal();
        if (seg === "minute" || seg === "second") {
          return [timeField.Separator({}, ":"), timeField.Segment({ segment: seg })];
        }
        if (seg === "dayPeriod") {
          return [timeField.Separator({}, " "), timeField.Segment({ segment: seg })];
        }
        return timeField.Segment({ segment: seg });
      },
      "TimeFieldSegments",
    );

    content.push(
      timeField.Input(inputProps, [segmentItems]),
      timeField.HiddenInput(hiddenInputProps),
      timeField.ValueDescription(),
    );

    if (!isUndef(description)) {
      content.push(timeField.Description(descriptionProps, description));
    }

    if (!isUndef(errorMessage)) {
      content.push(timeField.ErrorMessage(errorMessageProps, errorMessage));
    }

    return timeField.Root({ as, ...rest, ...rootProps } as TimeFieldRootProps<T>, content);
  },
  "TimeField",
);
