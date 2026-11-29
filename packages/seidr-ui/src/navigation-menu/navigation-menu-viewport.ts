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
import { DATA_COMPONENT_NAVIGATION_MENU, DATA_PART_VIEWPORT } from "../constants.js";
import { createDisclosureDataSet } from "../utils/dataset.js";
import { mapReactive } from "../utils/reactive.js";
import type { NavigationMenuViewportProps } from "./types.js";
import { resolveNavigationMenuChildren } from "./util.js";

/**
 * Shared viewport container for NavigationMenu content.
 */
export function NavigationMenuViewport<T extends keyof SeidrElementTagNameMap = "div">(
  props: NavigationMenuViewportProps<T> = {} as NavigationMenuViewportProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance,
    dataComponent = DATA_COMPONENT_NAVIGATION_MENU,
    ref: userRef,
    children: propsChildren,
    ...rest
  } = props;

  if (!instance) {
    throw new SeidrError("NavigationMenuViewport requires an instance coordinator");
  }

  const internalRef = createRef<HTMLElement>();
  const mergedRef = isRef(userRef) ? composeRefs(internalRef, userRef) : internalRef;

  internalRef.bind((el) => {
    instance.viewportRef(el);
  });

  if (getComponentScope()) {
    onUnmounted(() => {
      instance.viewportRef(null);
      if (isRef(userRef)) {
        userRef(null);
      }
    });
  }

  return $(
    as,
    {
      ref: mergedRef,
      dataOrientation: instance.orientation,
      dataState: mapReactive(instance.isOpen, (o) => (o ? "open" : "closed")),
      ...createDisclosureDataSet(instance.isOpen),
      dataComponent,
      dataPart: DATA_PART_VIEWPORT,
      ...rest,
    } as SeidrElementProps<T>,
    resolveNavigationMenuChildren(children, propsChildren),
  );
}
