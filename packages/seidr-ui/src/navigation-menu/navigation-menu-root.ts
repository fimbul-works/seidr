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
import { DATA_COMPONENT_NAVIGATION_MENU, DATA_PART_ROOT } from "../constants.js";
import type { NavigationMenuRootProps } from "./types.js";
import { resolveNavigationMenuChildren } from "./util.js";

/**
 * NavigationMenu root container factory (typically renders a <nav> landmark).
 */
export function NavigationMenuRoot<T extends keyof SeidrElementTagNameMap = "nav">(
  props: NavigationMenuRootProps<T> = {} as NavigationMenuRootProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "nav" as T,
    instance,
    dataComponent = DATA_COMPONENT_NAVIGATION_MENU,
    id: customId,
    ref: userRef,
    children: propsChildren,
    ...rest
  } = props;

  if (!instance) {
    throw new SeidrError("NavigationMenuRoot requires an instance coordinator");
  }

  const internalRef = createRef<HTMLElement>();
  const mergedRef = isRef(userRef) ? composeRefs(internalRef, userRef) : internalRef;

  internalRef.bind((el) => {
    instance.rootRef(el);
  });

  if (getComponentScope()) {
    onUnmounted(() => {
      instance.rootRef(null);
      if (isRef(userRef)) {
        userRef(null);
      }
    });
  }

  return $(
    as,
    {
      id: customId ?? instance.id,
      ref: mergedRef,
      dataOrientation: instance.orientation,
      dataComponent,
      dataPart: DATA_PART_ROOT,
      ...rest,
    } as SeidrElementProps<T>,
    resolveNavigationMenuChildren(children, propsChildren),
  );
}
