import { isTruthy } from "@fimbul-works/hvat";
import {
  type CleanupFunction,
  createRef,
  createValue,
  isObservable,
  mergeValues,
  type ObservableValue,
  type ReactiveValue,
  unwrapValue,
  useId,
} from "@fimbul-works/seidr";
import type { ValidationState } from "../form-control/types.js";
import { useFormControl } from "../form-control/use-form-control.js";
import { useFormResetListener } from "../hooks/use-form-reset-listener.js";
import { createControlledValue } from "../utils/controlled.js";
import { combineReactive, mapReactive } from "../utils/reactive.js";
import type {
  SegmentType,
  Time,
  TimeFieldGranularity,
  TimeFieldHourCycle,
  TimeFieldIntlTranslations,
  UseTimeFieldOptions,
  UseTimeFieldResult,
} from "./types.js";
import { DEFAULT_TIME_FIELD_INTL, formatTime, isTimeInRange } from "./util.js";

/**
 * Headless state and interaction coordinator for TimeField.
 */
export function useTimeField(options: UseTimeFieldOptions = {}): UseTimeFieldResult {
  const {
    value: userValue,
    defaultValue,
    onChange,
    hourCycle: userHourCycle = 12,
    granularity: userGranularity = "minute",
    forceLeadingZeros: userForceLeadingZeros = false,
    placeholder,
    min,
    max,
    translations: userTranslations,
    validationState: userValidationState,
    ...formControlOptions
  } = options;

  const translations: TimeFieldIntlTranslations = {
    ...DEFAULT_TIME_FIELD_INTL,
    ...userTranslations,
  };

  const hourCycle = mapReactive<TimeFieldHourCycle | undefined, TimeFieldHourCycle>(userHourCycle, (hc) =>
    hc === 24 ? 24 : 12,
  );
  const granularity = mapReactive<TimeFieldGranularity | undefined, TimeFieldGranularity>(
    userGranularity,
    (g) => g ?? "minute",
  );
  const forceLeadingZeros = mapReactive<boolean | undefined, boolean>(userForceLeadingZeros, (flz) => Boolean(flz));

  const controlled = createControlledValue<Time | undefined>({
    value: userValue,
    defaultValue,
    onChange: (next) => {
      if (next !== undefined) {
        onChange?.(next);
      }
    },
    isBlocked: () => formControl.isDisabled() || formControl.isReadOnly(),
  });

  const exposedValue: ObservableValue<Time | undefined> = isObservable<Time | undefined>(controlled.value)
    ? controlled.value
    : createValue<Time | undefined>(controlled.value, { hydrate: false, readOnly: true });

  const computedValidationState = combineReactive<ValidationState | undefined>(
    [controlled.value, userValidationState],
    () => {
      const cur = controlled.get();
      if (!isTimeInRange(cur, min, max)) {
        return "invalid";
      }
      return unwrapValue(userValidationState);
    },
  );

  const formControl = useFormControl({
    ...formControlOptions,
    id: formControlOptions.id ?? useId("TimeField"),
    validationState: computedValidationState,
  });

  const valueDescriptionId = createValue<string | undefined>(undefined, { hydrate: false });

  const registerValueDescription = (
    newId: ReactiveValue<string> | ObservableValue<string | undefined>,
  ): CleanupFunction => {
    if (isObservable<string | undefined>(newId)) {
      const unbind = newId.bind((val) => {
        valueDescriptionId(val);
      });
      return () => {
        unbind();
        valueDescriptionId(undefined);
      };
    }
    valueDescriptionId(newId);
    return () => {
      valueDescriptionId(undefined);
    };
  };

  const ariaDescribedBy = mergeValues(
    () => {
      const parts = [valueDescriptionId(), formControl.ariaDescribedBy()].filter(isTruthy);
      return parts.length > 0 ? parts.join(" ") : undefined;
    },
    { parents: [valueDescriptionId, formControl.ariaDescribedBy] },
  );

  const inputRef = createRef<HTMLElement>();
  const segmentElements = new Map<SegmentType, HTMLElement>();
  const enteredKeys = new Map<SegmentType, string>();

  useFormResetListener(inputRef, () => {
    enteredKeys.clear();
    controlled.reset();
  });

  const segmentsResult = combineReactive<SegmentType[]>([granularity, hourCycle], () => {
    const g = unwrapValue(granularity);
    const hc = unwrapValue(hourCycle);
    const list: SegmentType[] = ["hour"];
    if (g === "minute" || g === "second") list.push("minute");
    if (g === "second") list.push("second");
    if (hc === 12) list.push("dayPeriod");
    return list;
  });
  const segments: ObservableValue<SegmentType[]> = isObservable<SegmentType[]>(segmentsResult)
    ? segmentsResult
    : createValue<SegmentType[]>(segmentsResult, { hydrate: false, readOnly: true });

  const formattedValueResult = combineReactive<string>(
    [controlled.value, hourCycle, granularity, forceLeadingZeros],
    () =>
      formatTime(
        controlled.get(),
        unwrapValue(hourCycle),
        unwrapValue(granularity),
        unwrapValue(forceLeadingZeros),
        translations,
      ),
  );
  const formattedValue: ObservableValue<string> = isObservable<string>(formattedValueResult)
    ? formattedValueResult
    : createValue<string>(formattedValueResult, { hydrate: false, readOnly: true });

  const registerSegmentRef = (segment: SegmentType, el: HTMLElement | null) => {
    if (el) segmentElements.set(segment, el);
    else segmentElements.delete(segment);
  };

  const focusNext = (currentSegment: SegmentType) => {
    const list = segments();
    const idx = list.indexOf(currentSegment);
    if (idx !== -1 && idx < list.length - 1) {
      const nextSeg = list[idx + 1];
      segmentElements.get(nextSeg)?.focus();
    }
  };

  const focusPrevious = (currentSegment: SegmentType) => {
    const list = segments();
    const idx = list.indexOf(currentSegment);
    if (idx > 0) {
      const prevSeg = list[idx - 1];
      segmentElements.get(prevSeg)?.focus();
    }
  };

  const setValue = (patch: Partial<Time> | undefined) => {
    if (formControl.isDisabled() || formControl.isReadOnly()) return;

    if (!patch) {
      controlled.setValue(undefined);
      return;
    }

    const current = controlled.get() ?? {};
    const updated: Time = {
      hour: "hour" in patch ? patch.hour : current.hour,
      minute: "minute" in patch ? patch.minute : current.minute,
      second: "second" in patch ? patch.second : current.second,
    };

    controlled.setValue(updated);
  };

  const getSegmentValue = (segment: SegmentType): number | string | undefined => {
    const time = controlled.get() ?? placeholder;
    if (!time) return undefined;

    if (segment === "dayPeriod") {
      const h = time.hour ?? 0;
      return h >= 12 ? translations.pm : translations.am;
    }

    if (segment === "hour") {
      const h = time.hour;
      if (h === undefined) return undefined;
      if (unwrapValue(hourCycle) === 12) {
        if (h > 12) return h - 12;
        if (h === 0) return 12;
      }
      return h;
    }

    return time[segment];
  };

  const getSegmentText = (segment: SegmentType): string => {
    if (segment === "dayPeriod") {
      const val = getSegmentValue("dayPeriod");
      return typeof val === "string" ? val : translations.am;
    }

    const val = getSegmentValue(segment);
    if (val === undefined) {
      return "--";
    }

    const pad = segment !== "hour" ? 2 : unwrapValue(forceLeadingZeros) || unwrapValue(hourCycle) === 24 ? 2 : 1;

    return String(val).padStart(pad, "0");
  };

  const adjustSegment = (segment: SegmentType, delta: number) => {
    if (formControl.isDisabled() || formControl.isReadOnly()) return;
    enteredKeys.set(segment, "");

    const time = controlled.get() ?? placeholder ?? { hour: 0, minute: 0, second: 0 };

    if (segment === "dayPeriod") {
      const curH = time.hour ?? 0;
      const nextH = curH >= 12 ? curH - 12 : curH + 12;
      setValue({ hour: nextH });
      return;
    }

    if (segment === "hour") {
      const curH = time.hour ?? 0;
      if (unwrapValue(hourCycle) === 12) {
        const isPM = curH >= 12;
        const h12 = curH % 12;
        const next12 = (h12 + delta + 12) % 12;
        const resolved = next12 + (isPM ? 12 : 0);
        setValue({ hour: resolved });
      } else {
        const next = (curH + delta + 24) % 24;
        setValue({ hour: next });
      }
      return;
    }

    const curVal = time[segment] ?? 0;
    const nextVal = (curVal + delta + 60) % 60;
    setValue({ [segment]: nextVal });
  };

  const setSegmentMin = (segment: SegmentType) => {
    if (formControl.isDisabled() || formControl.isReadOnly()) return;
    enteredKeys.set(segment, "");

    if (segment === "dayPeriod") {
      const curH = controlled.get()?.hour ?? 0;
      if (curH >= 12) setValue({ hour: curH - 12 });
      return;
    }
    if (segment === "hour" && unwrapValue(hourCycle) === 12) {
      const curH = controlled.get()?.hour ?? 0;
      setValue({ hour: curH >= 12 ? 13 : 1 });
      return;
    }
    setValue({ [segment]: 0 });
  };

  const setSegmentMax = (segment: SegmentType) => {
    if (formControl.isDisabled() || formControl.isReadOnly()) return;
    enteredKeys.set(segment, "");

    if (segment === "dayPeriod") {
      const curH = controlled.get()?.hour ?? 0;
      if (curH < 12) setValue({ hour: curH + 12 });
      return;
    }
    if (segment === "hour") {
      if (unwrapValue(hourCycle) === 12) {
        const curH = controlled.get()?.hour ?? 0;
        setValue({ hour: curH >= 12 ? 12 : 0 });
      } else {
        setValue({ hour: 23 });
      }
      return;
    }
    setValue({ [segment]: 59 });
  };

  const handleSegmentKeyInput = (segment: SegmentType, key: string): boolean => {
    if (formControl.isDisabled() || formControl.isReadOnly()) return false;

    if (segment === "dayPeriod") {
      const k = key.toLowerCase();
      const amChar = translations.am.charAt(0).toLowerCase();
      const pmChar = translations.pm.charAt(0).toLowerCase();

      if (k === "a" || k === amChar) {
        const curH = controlled.get()?.hour ?? 0;
        if (curH >= 12) setValue({ hour: curH - 12 });
        focusNext("dayPeriod");
        return true;
      }
      if (k === "p" || k === pmChar) {
        const curH = controlled.get()?.hour ?? 0;
        if (curH < 12) setValue({ hour: curH + 12 });
        focusNext("dayPeriod");
        return true;
      }
      return false;
    }

    if (!/^\d$/.test(key)) return false;

    const hc = unwrapValue(hourCycle);
    const maxVal = segment === "hour" ? (hc === 12 ? 12 : 23) : 59;
    let currentKeys = (enteredKeys.get(segment) ?? "") + key;
    let num = Number.parseInt(currentKeys, 10);

    if (num > maxVal) {
      currentKeys = key;
      num = Number.parseInt(key, 10);
    }

    let resolvedNum = num;
    if (segment === "hour" && hc === 12) {
      const curH = controlled.get()?.hour ?? 0;
      const isPM = curH >= 12;
      if (isPM && num < 12) resolvedNum = num + 12;
      else if (!isPM && num === 12) resolvedNum = 0;
    }

    setValue({ [segment]: resolvedNum });

    if (num * 10 > maxVal || currentKeys.length >= 2) {
      enteredKeys.set(segment, "");
      focusNext(segment);
    } else {
      enteredKeys.set(segment, currentKeys);
    }

    return true;
  };

  const handleSegmentBackspace = (segment: SegmentType) => {
    if (formControl.isDisabled() || formControl.isReadOnly()) return;

    if (segment === "dayPeriod") {
      focusPrevious("dayPeriod");
      return;
    }

    const currentVal = controlled.get()?.[segment];
    if (currentVal === undefined) {
      focusPrevious(segment);
      return;
    }

    enteredKeys.set(segment, "");
    setValue({ [segment]: undefined });
  };

  return {
    value: exposedValue,
    setValue,
    formattedValue,
    hourCycle,
    granularity,
    forceLeadingZeros,
    placeholder,
    min,
    max,
    translations,
    segments,
    formControl,
    isDisabled: formControl.isDisabled,
    isReadOnly: formControl.isReadOnly,
    isRequired: formControl.isRequired,
    validationState: formControl.validationState,
    valueDescriptionId,
    registerValueDescription,
    ariaDescribedBy,
    inputRef,
    registerSegmentRef,
    focusNext,
    focusPrevious,
    getSegmentValue,
    getSegmentText,
    adjustSegment,
    setSegmentMin,
    setSegmentMax,
    handleSegmentKeyInput,
    handleSegmentBackspace,
  };
}
