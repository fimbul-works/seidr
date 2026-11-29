import {
  $,
  composeRefs,
  createRef,
  isRef,
  mergeStyleProps,
  type Ref,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_TIME_FIELD, DATA_PART_SEGMENT } from "../constants.js";
import { extractARIAProps } from "../utils/aria.js";
import { composeEventHandlers } from "../utils/events.js";
import { combineReactive, deriveId, mapReactive, orReactive, toARIABool, toDataAttr } from "../utils/reactive.js";
import type { TimeFieldSegmentProps } from "./types.js";
import { PAGE_STEP, resolveChildren } from "./util.js";
import { isNum, isUndef } from "@fimbul-works/hvat";

/**
 * Interactive segment token (hours, minutes, seconds, AM/PM) adhering to the WAI-ARIA SpinButton pattern.
 */
export function TimeFieldSegment<T extends keyof SeidrElementTagNameMap = "div">(
  props: TimeFieldSegmentProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    segment,
    instance,
    dataComponent = DATA_COMPONENT_TIME_FIELD,
    id: customId,
    ref: userRef,
    onclick: userOnClick,
    onkeydown: userOnKeyDown,
    onbeforeinput: userOnBeforeInput,
    style: userStyle,
    children: propsChildren,
    ...rawRest
  } = props;

  if (!instance) {
    throw new SeidrError("TimeFieldSegment requires an instance coordinator");
  }

  const [ariaProps, rest] = extractARIAProps(rawRest);

  const internalRef = createRef<SeidrElementTagNameMap[T], Ref<SeidrElementTagNameMap[T]>>();
  const composedRef = isRef<SeidrElementTagNameMap[T]>(userRef)
    ? composeRefs<SeidrElementTagNameMap[T]>(internalRef, userRef)
    : internalRef;

  internalRef.bind((el) => {
    instance.registerSegmentRef(segment, el as HTMLElement | null);
  });

  const handleClick = composeEventHandlers(userOnClick, () => {}, { checkDefaultPrevented: true });

  const handleKeyDown = composeEventHandlers(
    userOnKeyDown,
    (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (instance.isDisabled() || instance.isReadOnly()) return;

      switch (e.key) {
        case "ArrowUp":
          e.preventDefault();
          instance.adjustSegment(segment, 1);
          break;
        case "ArrowDown":
          e.preventDefault();
          instance.adjustSegment(segment, -1);
          break;
        case "PageUp":
          e.preventDefault();
          instance.adjustSegment(segment, segment === "dayPeriod" ? 1 : PAGE_STEP[segment]);
          break;
        case "PageDown":
          e.preventDefault();
          instance.adjustSegment(segment, segment === "dayPeriod" ? -1 : -PAGE_STEP[segment]);
          break;
        case "Home":
          e.preventDefault();
          instance.setSegmentMin(segment);
          break;
        case "End":
          e.preventDefault();
          instance.setSegmentMax(segment);
          break;
        case "Backspace":
        case "Delete":
          e.preventDefault();
          instance.handleSegmentBackspace(segment);
          break;
        default:
          if (e.key.length === 1) {
            const handled = instance.handleSegmentKeyInput(segment, e.key);
            if (handled) {
              e.preventDefault();
            }
          }
          break;
      }
    },
    { checkDefaultPrevented: true },
  );

  const handleBeforeInput = composeEventHandlers(
    userOnBeforeInput,
    (e: InputEvent) => {
      e.preventDefault();
      if (instance.isDisabled() || instance.isReadOnly()) return;
      if (e.data != null) {
        instance.handleSegmentKeyInput(segment, e.data);
      }
    },
    { checkDefaultPrevented: true },
  );

  const segmentId = customId ?? deriveId(instance.formControl.id, `segment-${segment}`);

  const ariaValueMin =
    segment === "dayPeriod"
      ? undefined
      : mapReactive(instance.hourCycle, (c) => (segment === "hour" && c === 12 ? 1 : 0));

  const ariaValueMax =
    segment === "dayPeriod"
      ? undefined
      : mapReactive(instance.hourCycle, (c) => (segment === "hour" ? (c === 12 ? 12 : 23) : 59));

  const ariaValueNow = combineReactive([instance.value, instance.hourCycle], () => {
    const v = instance.getSegmentValue(segment);
    return isNum(v) ? v : undefined;
  });

  const segmentText = combineReactive([instance.value, instance.hourCycle, instance.forceLeadingZeros], () =>
    instance.getSegmentText(segment),
  );

  const isPlaceholder = mapReactive(instance.value, (v) => isUndef(v?.[segment === "dayPeriod" ? "hour" : segment]));

  const isNonEditable = orReactive(instance.isDisabled, instance.isReadOnly);

  const ariaLabelledBy = combineReactive(
    [segmentId, instance.formControl.ariaLabelledBy, ariaProps.ariaLabelledBy],
    () => {
      const formLabel = unwrapValue(instance.formControl.ariaLabelledBy);
      const userLabel = unwrapValue(ariaProps.ariaLabelledBy);
      if (!formLabel && !userLabel) return undefined;
      const parts = [unwrapValue(segmentId), formLabel, userLabel].filter(Boolean);
      return parts.length > 0 ? parts.join(" ") : undefined;
    },
  );

  const ariaDescribedBy = combineReactive(
    [instance.segments, instance.formControl.isInvalid, instance.ariaDescribedBy, ariaProps.ariaDescribedBy],
    () => {
      const firstSeg = instance.segments()[0];
      const includeFieldDesc = segment === firstSeg || instance.formControl.isInvalid();
      const fieldDesc = includeFieldDesc ? instance.ariaDescribedBy() : undefined;
      const userDesc = unwrapValue(ariaProps.ariaDescribedBy);
      const parts = [fieldDesc, userDesc].filter(Boolean);
      return parts.length > 0 ? parts.join(" ") : undefined;
    },
  );

  const baseStyle: Record<string, string> = {
    caretColor: "transparent",
    outline: "none",
  };

  const resolvedChildren = resolveChildren(children, propsChildren);

  return $(
    as,
    {
      ref: composedRef,
      id: segmentId,
      role: "spinbutton",
      tabIndex: mapReactive(instance.isDisabled, (d) => (d ? -1 : 0)),
      ariaDisabled: toARIABool(instance.isDisabled),
      ariaReadOnly: toARIABool(instance.isReadOnly),
      ariaValueMin,
      ariaValueMax,
      ariaValueNow,
      ariaValueText: segmentText,
      ariaLabel: ariaProps.ariaLabel ?? instance.translations[segment],
      ariaLabelledBy,
      ariaDescribedBy,
      ...(!isUndef(ariaProps.ariaErrorMessage) ? { ariaErrorMessage: ariaProps.ariaErrorMessage } : {}),
      dataType: segment,
      dataPlaceholder: toDataAttr(isPlaceholder),
      contentEditable: mapReactive(isNonEditable, (nonEditable) => (nonEditable ? undefined : "true")),
      inputMode: segment === "dayPeriod" ? "text" : "numeric",
      spellcheck: false,
      autocapitalize: "off",
      style: mergeStyleProps(baseStyle, userStyle),
      ...instance.formControl.dataset,
      dataComponent,
      dataPart: DATA_PART_SEGMENT,
      ...(userOnClick ? { onclick: handleClick } : {}),
      onkeydown: handleKeyDown,
      onbeforeinput: handleBeforeInput,
      ...rest,
    } as SeidrElementProps<T>,
    isUndef(resolvedChildren) ? segmentText : resolvedChildren,
  );
}
