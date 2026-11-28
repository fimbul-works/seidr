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
import { DATA_COMPONENT_SEGMENTED_CONTROL, DATA_PART_INDICATOR } from "../constants.js";
import { combineReactive, toDataAttr } from "../utils/reactive.js";
import type { UseSegmentedControlResult } from "./types.js";

export interface SegmentedControlIndicatorOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  /**
   * The HTML element tag name to render.
   * @default "div"
   */
  as?: T;

  /**
   * Explicit segmented control instance providing reactive state.
   */
  instance?: UseSegmentedControlResult;

  /**
   * Component identifier override for delegating components.
   */
  dataComponent?: string;

  /**
   * Part identifier override.
   */
  dataPart?: string;
}

export type SegmentedControlIndicatorProps<T extends keyof SeidrElementTagNameMap = "div"> =
  SegmentedControlIndicatorOptions<T> & Omit<SeidrElementProps<T>, keyof SegmentedControlIndicatorOptions<T>>;

/**
 * Visual indicator that tracks and highlights the active segment item (role="presentation").
 */
export function SegmentedControlIndicator<T extends keyof SeidrElementTagNameMap = "div">(
  props: SegmentedControlIndicatorProps<T> = {} as SegmentedControlIndicatorProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "div" as T,
    instance: sc,
    style: userStyle,
    dataComponent = DATA_COMPONENT_SEGMENTED_CONTROL,
    dataPart = DATA_PART_INDICATOR,
    ...rest
  } = props;

  if (!sc) {
    throw new SeidrError("SegmentedControlIndicator requires an instance coordinator");
  }

  if (!getComponentScope()) {
    throw new SeidrError("SegmentedControlIndicator must be called within a component scope");
  }

  const offset = createValue(0, { hydrate: false });
  const width = createValue(0, { hydrate: false });
  const height = createValue(0, { hydrate: false });
  const isResizing = createValue(false, { hydrate: false });
  const isActive = createValue(false, { hydrate: false });

  const updatePosition = (target: HTMLElement | null) => {
    if (!target) {
      isActive(false);
      offset(0);
      width(0);
      height(0);
      return;
    }

    isActive(true);
    const w = target.offsetWidth;
    const h = target.offsetHeight;
    const x = target.offsetLeft;
    const y = target.offsetTop;

    offset(unwrapValue(sc.orientation) === "horizontal" ? x : y);
    width(w);
    height(h);
  };

  inClient(() => {
    let ro: ResizeObserver | undefined;
    let unbindElement: (() => void) | undefined;
    let unbindOrientation: (() => void) | undefined;
    let resizeRafId: number | undefined;

    const clearResizeFrame = () => {
      if (resizeRafId !== undefined) {
        cancelAnimationFrame(resizeRafId);
        resizeRafId = undefined;
      }
    };

    onMounted(() => {
      ro =
        typeof ResizeObserver !== "undefined"
          ? new ResizeObserver(() => {
              isResizing(true);
              updatePosition(sc.selectedItemElement());
              clearResizeFrame();
              if (typeof requestAnimationFrame === "function") {
                resizeRafId = requestAnimationFrame(() => {
                  resizeRafId = undefined;
                  isResizing(false);
                });
              } else {
                isResizing(false);
              }
            })
          : undefined;

      unbindElement = sc.selectedItemElement.bind((el) => {
        updatePosition(el);
        ro?.disconnect();
        if (el) {
          ro?.observe(el);
        }
        const root = sc.rootRef();
        if (root) {
          ro?.observe(root);
        }
      });

      if (isObservable(sc.orientation)) {
        unbindOrientation = sc.orientation.watch(() => {
          updatePosition(sc.selectedItemElement());
        });
      }
    });

    onUnmounted(() => {
      clearResizeFrame();
      unbindElement?.();
      unbindOrientation?.();
      ro?.disconnect();
    });
  });

  const transform = combineReactive([offset, sc.orientation], () =>
    unwrapValue(sc.orientation) === "horizontal" ? `translateX(${offset()}px)` : `translateY(${offset()}px)`,
  );
  const widthPx = width.as((w) => `${w}px`);
  const heightPx = height.as((h) => `${h}px`);

  const baseStyle: ReactiveStyleDeclaration & Record<`--${string}`, ReactiveValue<string | undefined>> = {
    "--seidr-segmented-control-indicator-transform": transform,
    "--seidr-segmented-control-indicator-width": widthPx,
    "--seidr-segmented-control-indicator-height": heightPx,
    transform,
    width: widthPx,
    height: heightPx,
  };

  return $(
    as,
    {
      role: "presentation",
      dataOrientation: sc.orientation,
      dataResizing: toDataAttr(isResizing),
      dataState: isActive.as((a) => (a ? "active" : "inactive")),
      dataComponent,
      dataPart,
      style: mergeStyleProps(baseStyle as ReactiveStyleDeclaration, userStyle),
      ...rest,
    } as SeidrElementProps<T>,
    children,
  );
}
