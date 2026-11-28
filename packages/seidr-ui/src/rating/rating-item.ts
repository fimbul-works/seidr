import {
  $,
  composeRefs,
  createRef,
  type DerivedValue,
  isRef,
  onUnmounted,
  type Ref,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_PART_ITEM } from "../constants.js";
import { extractARIAProps } from "../utils/aria.js";
import { composeEventHandlers } from "../utils/events.js";
import { combineReactive, mapReactive, toARIABool, toARIABoolStrict, toDataAttr } from "../utils/reactive.js";
import type { RatingItemProps, RatingItemState } from "./types.js";
import { resolveChildren } from "./util.js";

/**
 * Individual score item within a Rating group (role="radio").
 */
export function RatingItem<T extends keyof SeidrElementTagNameMap = "span">(
  props: RatingItemProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "span" as T,
    value,
    instance,
    dataComponent,
    dataPart = DATA_PART_ITEM,
    ref: userRef,
    tabIndex: customTabIndex,
    onclick: userOnClick,
    onkeydown: userOnKeyDown,
    onpointermove: userOnPointerMove,
    onpointerenter: userOnPointerEnter,
    children: propsChildren,
    ...rest
  } = props;

  if (!instance) {
    throw new SeidrError("RatingItem requires an instance coordinator");
  }

  if (typeof value !== "number") {
    throw new SeidrError("RatingItem requires a numeric 'value' prop");
  }

  const [ariaProps, cleanRest] = extractARIAProps(rest);

  const internalRef: Ref<SeidrElementTagNameMap[T]> = createRef();

  const unbind = internalRef.bind((el) => {
    instance.registerItem(value, typeof HTMLElement !== "undefined" && el instanceof HTMLElement ? el : null);
  });

  onUnmounted(() => {
    unbind();
    instance.registerItem(value, null);
    if (isRef(userRef)) {
      userRef(null);
    }
  });

  const effectiveRef = isRef(userRef)
    ? composeRefs<SeidrElementTagNameMap[T]>(internalRef, userRef as Ref<SeidrElementTagNameMap[T]>)
    : internalRef;

  const state: DerivedValue<RatingItemState> = instance.getItemState(value);

  const isChecked = mapReactive(instance.value, (v) => v > 0 && Math.ceil(v) === value);

  const tabIndex =
    customTabIndex ??
    combineReactive([instance.isDisabled, instance.value], () => {
      if (unwrapValue(instance.isDisabled)) return undefined;
      const v = unwrapValue(instance.value);
      const activeVal = v <= 0 ? 1 : Math.ceil(v);
      return activeVal === value ? 0 : -1;
    });

  const handleClick = composeEventHandlers<PointerEvent>(
    userOnClick,
    () => {
      instance.commitItemValue(value);
    },
    { checkDefaultPrevented: true },
  );

  const handleKeyDown = composeEventHandlers<KeyboardEvent>(
    userOnKeyDown,
    (e) => {
      if (unwrapValue(instance.isDisabled) || unwrapValue(instance.isReadOnly)) return;
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        instance.commitItemValue(value);
      }
    },
    { checkDefaultPrevented: true },
  );

  const handlePointerMove = composeEventHandlers<PointerEvent>(
    userOnPointerMove,
    (e) => {
      const el = internalRef();
      if (typeof HTMLElement !== "undefined" && el instanceof HTMLElement) {
        instance.handleItemPointerMove(e, value, el);
      }
    },
    { checkDefaultPrevented: true },
  );

  const handlePointerEnter = composeEventHandlers<PointerEvent>(
    userOnPointerEnter,
    (e) => {
      const el = internalRef();
      if (typeof HTMLElement !== "undefined" && el instanceof HTMLElement) {
        instance.handleItemPointerEnter(e, value, el);
      }
    },
    { checkDefaultPrevented: true },
  );

  return $(
    as,
    {
      ref: effectiveRef,
      role: "radio",
      ariaLabel: ariaProps.ariaLabel ?? `${value} ${value === 1 ? "star" : "stars"}`,
      ariaLabelledBy: ariaProps.ariaLabelledBy,
      ariaDescribedBy: ariaProps.ariaDescribedBy,
      ariaErrorMessage: ariaProps.ariaErrorMessage,
      ariaChecked: toARIABoolStrict(isChecked),
      ariaDisabled: toARIABool(instance.isDisabled),
      tabIndex,
      ...instance.dataset,
      dataComponent: dataComponent ?? instance.dataComponent,
      dataPart,
      dataValue: String(value),
      dataState: state,
      dataChecked: toDataAttr(isChecked),
      dataHighlighted: state.as((s) => (s !== "unchecked" ? "" : undefined)),
      dataHalf: state.as((s) => (s === "half" ? "" : undefined)),
      onclick: handleClick,
      onkeydown: handleKeyDown,
      onpointermove: handlePointerMove,
      onpointerenter: handlePointerEnter,
      ...cleanRest,
    } as SeidrElementProps<T>,
    resolveChildren(children, propsChildren),
  );
}
