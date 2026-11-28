import {
  $,
  composeRefs,
  createRef,
  getComponentScope,
  isRef,
  onUnmounted,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_POPOVER, DATA_PART_ANCHOR } from "../constants.js";
import type { PopoverAnchorProps } from "./types.js";

/**
 * An optional element to position the PopoverContent against instead of the trigger.
 */
export function PopoverAnchor<T extends keyof SeidrElementTagNameMap = "div">(
  props: PopoverAnchorProps<T> = {} as PopoverAnchorProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const { as = "div" as T, instance: popover, dataComponent = DATA_COMPONENT_POPOVER, ref: userRef, ...rest } = props;

  if (!popover) {
    throw new SeidrError("PopoverAnchor requires an instance coordinator");
  }

  const internalRef = createRef<HTMLElement>();
  const mergedRef = isRef(userRef) ? composeRefs(internalRef, userRef) : internalRef;

  internalRef.bind((el) => {
    popover.anchorRef(el);
  });

  if (getComponentScope()) {
    onUnmounted(() => {
      popover.anchorRef(null);
      if (isRef(userRef)) {
        userRef(null);
      }
    });
  }

  return $(
    as,
    {
      ref: mergedRef,
      dataComponent,
      dataPart: DATA_PART_ANCHOR,
      ...popover.dataset,
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
