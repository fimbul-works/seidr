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
import { DATA_COMPONENT_SLIDER, DATA_PART_ROOT } from "../constants.js";
import { toDataAttr } from "../utils/reactive.js";
import type { SliderRootProps } from "./types.js";

/**
 * Root container for all parts of a slider component (role="group").
 */
export function SliderRoot<T extends keyof SeidrElementTagNameMap = "div">(
  props: SliderRootProps<T> = {},
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance: slider,
    id: customId,
    ref: userRef,
    dataComponent = DATA_COMPONENT_SLIDER,
    dataPart = DATA_PART_ROOT,
    ...rest
  } = props;

  if (!slider) {
    throw new SeidrError("SliderRoot requires an instance coordinator");
  }

  const rootRef: Ref<SeidrElementTagNameMap[T]> = createRef();
  const unbind = rootRef.bind((el) => {
    slider.rootRef(typeof HTMLElement !== "undefined" && el instanceof HTMLElement ? el : null);
  });

  onUnmounted(() => {
    unbind();
    slider.rootRef(null);
    if (isRef(userRef)) {
      userRef(null);
    }
  });

  const effectiveRef = isRef(userRef)
    ? composeRefs<SeidrElementTagNameMap[T]>(rootRef, userRef as Ref<SeidrElementTagNameMap[T]>)
    : rootRef;

  return $(
    as,
    {
      id: customId ?? slider.id,
      ref: effectiveRef,
      role: "group",
      dataDragging: toDataAttr(slider.isDragging),
      ...slider.dataset,
      dataComponent,
      dataPart,
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
