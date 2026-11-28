import {
  $,
  composeRefs,
  createRef,
  getComponentScope,
  isRef,
  mergeStyleProps,
  onUnmounted,
  type ReactiveStyleDeclaration,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_POPPER, DATA_PART_POSITIONER } from "../constants.js";
import type { PopperPositionerProps } from "./types.js";

/**
 * Floating container element positioned relative to the popper anchor.
 */
export function PopperPositioner<T extends keyof SeidrElementTagNameMap = "div">(
  props: PopperPositionerProps<T> = {} as PopperPositionerProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance: popper,
    ref: userRef,
    style: userStyle,
    dataComponent = DATA_COMPONENT_POPPER,
    ...rest
  } = props;

  if (!popper) {
    throw new SeidrError("PopperPositioner requires an instance coordinator");
  }

  const internalRef = createRef<SeidrElementTagNameMap[T]>();
  const mergedRef = isRef(userRef) ? composeRefs(internalRef, userRef) : internalRef;

  internalRef.bind((el) => {
    popper.positionerRef(el);
  });

  if (getComponentScope()) {
    onUnmounted(() => {
      popper.positionerRef(null);
      if (isRef(userRef)) {
        userRef(null);
      }
    });
  }

  const baseStyle: ReactiveStyleDeclaration = {
    position: "absolute",
    top: "0",
    left: "0",
    minWidth: "max-content",
  };

  return $(
    as,
    {
      ref: mergedRef,
      dataComponent,
      dataPart: DATA_PART_POSITIONER,
      dataPopperPositioner: "",
      dataPlacement: popper.currentPlacement,
      style: mergeStyleProps(baseStyle, userStyle),
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
