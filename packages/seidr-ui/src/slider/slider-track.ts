import {
  $,
  composeRefs,
  createRef,
  isRef,
  mergeStyleProps,
  onUnmounted,
  type Ref,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_SLIDER, DATA_PART_TRACK } from "../constants.js";
import { composeEventHandlers } from "../utils/events.js";
import type { SliderTrackProps } from "./types.js";

/**
 * Visual rail container for the slider thumb and fill.
 */
export function SliderTrack<T extends keyof SeidrElementTagNameMap = "div">(
  props: SliderTrackProps<T> = {},
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance: slider,
    ref: userRef,
    style: userStyle,
    onpointerdown: userOnPointerDown,
    dataComponent = DATA_COMPONENT_SLIDER,
    dataPart = DATA_PART_TRACK,
    ...rest
  } = props;

  if (!slider) {
    throw new SeidrError("SliderTrack requires an instance coordinator");
  }

  const trackRef: Ref<SeidrElementTagNameMap[T]> = createRef();
  const unbind = trackRef.bind((el) => {
    slider.registerTrack(typeof HTMLElement !== "undefined" && el instanceof HTMLElement ? el : null);
  });

  onUnmounted(() => {
    unbind();
    slider.registerTrack(null);
    if (isRef(userRef)) {
      userRef(null);
    }
  });

  const effectiveRef = isRef(userRef)
    ? composeRefs<SeidrElementTagNameMap[T]>(trackRef, userRef as Ref<SeidrElementTagNameMap[T]>)
    : trackRef;

  const handlePointerDown = composeEventHandlers(
    userOnPointerDown,
    (e: PointerEvent) => {
      slider.handleTrackPointerDown(e);
    },
    { checkDefaultPrevented: true },
  );

  return $(
    as,
    {
      ref: effectiveRef,
      onpointerdown: handlePointerDown,
      style: mergeStyleProps({ touchAction: "none" }, userStyle),
      ...slider.dataset,
      dataComponent,
      dataPart,
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
