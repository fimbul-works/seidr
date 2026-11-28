import {
  $,
  createValue,
  getComponentScope,
  inClient,
  isObservable,
  mergeStyleProps,
  onMounted,
  onUnmounted,
  type ReactiveStyleDeclaration,
  type ReactiveValue,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_TABS, DATA_PART_INDICATOR } from "../constants.js";
import { combineReactive } from "../utils/reactive.js";
import type { TabsIndicatorProps } from "./types.js";

/**
 * Visual indicator that tracks and highlights the active tab trigger (role="presentation").
 */
export function TabsIndicator<T extends keyof SeidrElementTagNameMap = "div">(
  props: TabsIndicatorProps<T> = {},
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance: tabs,
    style: userStyle,
    dataComponent = DATA_COMPONENT_TABS,
    dataPart = DATA_PART_INDICATOR,
    ...rest
  } = props;

  if (!tabs) {
    throw new SeidrError("TabsIndicator requires an instance coordinator");
  }

  if (!getComponentScope()) {
    throw new SeidrError("TabsIndicator must be called within a component scope");
  }

  const offset = createValue(0, { hydrate: false });
  const size = createValue(0, { hydrate: false });

  const updatePosition = (target: HTMLElement | null) => {
    if (!target) {
      offset(0);
      size(0);
      return;
    }
    if (unwrapValue(tabs.orientation) === "horizontal") {
      offset(target.offsetLeft);
      size(target.offsetWidth);
    } else {
      offset(target.offsetTop);
      size(target.offsetHeight);
    }
  };

  inClient(() => {
    let ro: ResizeObserver | undefined;
    let unbindElement: (() => void) | undefined;
    let unbindOrientation: (() => void) | undefined;

    onMounted(() => {
      ro =
        typeof ResizeObserver !== "undefined"
          ? new ResizeObserver(() => {
              updatePosition(tabs.selectedTabElement());
            })
          : undefined;

      unbindElement = tabs.selectedTabElement.bind((el) => {
        updatePosition(el);
        ro?.disconnect();
        if (el) {
          ro?.observe(el);
        }
      });

      if (isObservable(tabs.orientation)) {
        unbindOrientation = tabs.orientation.watch(() => {
          updatePosition(tabs.selectedTabElement());
        });
      }
    });

    onUnmounted(() => {
      unbindElement?.();
      unbindOrientation?.();
      ro?.disconnect();
    });
  });

  const transform = combineReactive([offset, tabs.orientation], () =>
    unwrapValue(tabs.orientation) === "horizontal" ? `translateX(${offset()}px)` : `translateY(${offset()}px)`,
  );
  const sizePx = size.as((s) => `${s}px`);

  const baseStyle: ReactiveStyleDeclaration & Record<`--${string}`, ReactiveValue<string | undefined>> = {
    "--seidr-tabs-indicator-transform": transform,
    "--seidr-tabs-indicator-size": sizePx,
    transform,
    ...(isObservable(tabs.orientation)
      ? {
          width: combineReactive([size, tabs.orientation], () =>
            unwrapValue(tabs.orientation) === "horizontal" ? `${size()}px` : undefined,
          ),
          height: combineReactive([size, tabs.orientation], () =>
            unwrapValue(tabs.orientation) === "vertical" ? `${size()}px` : undefined,
          ),
        }
      : unwrapValue(tabs.orientation) === "horizontal"
        ? { width: sizePx }
        : { height: sizePx }),
  };

  return $(
    as,
    {
      role: "presentation",
      ...tabs.dataset,
      dataComponent,
      dataPart,
      style: mergeStyleProps(baseStyle as ReactiveStyleDeclaration, userStyle),
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
