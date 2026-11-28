import {
  $,
  composeRefs,
  createRef,
  isRef,
  onUnmounted,
  type Ref,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_PART_ROOT } from "../constants.js";
import { combineARIADescribedBy, combineARIALabelledBy, extractARIAProps } from "../utils/aria.js";
import { composeEventHandlers } from "../utils/events.js";
import { toARIABool } from "../utils/reactive.js";
import type { RatingRootProps } from "./types.js";
import { resolveChildren } from "./util.js";

/**
 * Top-level container element for the Rating system (role="radiogroup").
 */
export function RatingRoot<T extends keyof SeidrElementTagNameMap = "div">(
  props: RatingRootProps<T> = {} as RatingRootProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance,
    id: customId,
    dataComponent,
    dataPart = DATA_PART_ROOT,
    ref: userRef,
    onkeydown: userOnKeyDown,
    onpointerleave: userOnPointerLeave,
    children: propsChildren,
    ...rest
  } = props;

  if (!instance) {
    throw new SeidrError("RatingRoot requires an instance coordinator");
  }

  const [ariaProps, cleanRest] = extractARIAProps(rest);

  const internalRef: Ref<SeidrElementTagNameMap[T]> = createRef();

  const unbind = internalRef.bind((el) => {
    instance.rootRef(typeof HTMLElement !== "undefined" && el instanceof HTMLElement ? el : null);
  });

  onUnmounted(() => {
    unbind();
    instance.rootRef(null);
    if (isRef(userRef)) {
      userRef(null);
    }
  });

  const effectiveRef = isRef(userRef)
    ? composeRefs<SeidrElementTagNameMap[T]>(internalRef, userRef as Ref<SeidrElementTagNameMap[T]>)
    : internalRef;

  const handleKeyDown = composeEventHandlers<KeyboardEvent>(
    userOnKeyDown,
    (e) => {
      instance.handleRootKeyDown(e);
    },
    { checkDefaultPrevented: true },
  );

  const handlePointerLeave = composeEventHandlers<PointerEvent>(
    userOnPointerLeave,
    (e) => {
      if (e.pointerType === "touch") return;
      instance.setHoveredValue(null);
    },
    { checkDefaultPrevented: true },
  );

  const effectiveId = customId ?? instance.id;
  const effectiveAriaLabel = ariaProps.ariaLabel ?? instance.ariaLabel;

  const effectiveAriaLabelledBy = combineARIALabelledBy({
    ariaLabelledBy: ariaProps.ariaLabelledBy,
    ariaLabel: effectiveAriaLabel,
    internalLabelId: instance.formControl.labelId,
    fieldId: effectiveId,
  });

  const effectiveAriaDescribedBy = combineARIADescribedBy({
    ariaDescribedBy: ariaProps.ariaDescribedBy,
    internalDescribedBy: instance.formControl.ariaDescribedBy,
  });

  return $(
    as,
    {
      id: effectiveId,
      ref: effectiveRef,
      role: "radiogroup",
      ariaLabel: effectiveAriaLabel,
      ariaLabelledBy: effectiveAriaLabelledBy,
      ariaDescribedBy: effectiveAriaDescribedBy,
      ariaErrorMessage: ariaProps.ariaErrorMessage,
      ariaOrientation: instance.orientation,
      ariaRequired: toARIABool(instance.formControl.isRequired),
      ariaInvalid: toARIABool(instance.formControl.isInvalid),
      ariaDisabled: toARIABool(instance.isDisabled),
      ariaReadOnly: toARIABool(instance.isReadOnly),
      ...instance.dataset,
      dataComponent: dataComponent ?? instance.dataComponent,
      dataPart,
      onkeydown: handleKeyDown,
      onpointerleave: handlePointerLeave,
      ...cleanRest,
    } as SeidrElementProps<T>,
    resolveChildren(children, propsChildren),
  );
}
