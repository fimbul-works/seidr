import { easeInOutCubic, tween } from "@fimbul-works/flaedi";
import { isObj, isUndef } from "@fimbul-works/hvat";
import {
  $,
  composeRefs,
  createRef,
  createValue,
  type DerivedValue,
  getComponentScope,
  inClient,
  isObservable,
  isRef,
  mergeStyleProps,
  mergeValues,
  onMounted,
  onUnmounted,
  type ReactiveStyleDeclaration,
  type ReactiveValue,
  type Ref,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  Show,
  unwrapValue,
  wrapValueObject,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_COLLAPSIBLE, DATA_PART_CONTENT } from "../constants.js";
import { combineReactive, mapReactive } from "../utils/reactive.js";
import type { CollapsibleAnimationOptions, UseCollapsibleResult } from "./types.js";

export interface CollapsibleContentOptions<T extends keyof SeidrElementTagNameMap = "div"> {
  /**
   * The HTML element tag name to render.
   * @default "div"
   */
  as?: T;

  /**
   * Explicit instance providing reactive state.
   */
  instance?: UseCollapsibleResult;

  /**
   * Used to force mounting the collapsible content when more control is needed (e.g. for CSS transitions).
   */
  forceMount?: ReactiveValue<boolean>;

  /**
   * Animation configuration using Flaedi, or `false` to disable JS tweening.
   * @default true
   */
  animation?: boolean | CollapsibleAnimationOptions;
}

export type CollapsibleContentProps<T extends keyof SeidrElementTagNameMap = "div"> = CollapsibleContentOptions<T> &
  Omit<SeidrElementProps<T>, "forceMount">;

/**
 * Contains the content to be rendered when the collapsible is expanded.
 * Supports smooth JavaScript height tweening via Flaedi and CSS custom property animations.
 */
export function CollapsibleContent<T extends keyof SeidrElementTagNameMap = "div">(
  props: CollapsibleContentProps<T>,
  children?: SeidrChild,
): DerivedValue<SeidrElementTagNameMap[T] | null> {
  const {
    as = "div" as T,
    instance: col,
    forceMount,
    id: customId,
    ref: userRef,
    style,
    animation = true,
    ...rest
  } = props;

  if (!col) {
    throw new SeidrError("CollapsibleContent requires an instance coordinator");
  }

  if (!getComponentScope()) {
    throw new SeidrError("CollapsibleContent must be used inside a component");
  }

  const isAnimationEnabled = animation !== false;
  const animOptions = isObj(animation) ? animation : {};
  const durationMs = animOptions.duration ?? 250;
  const easingFn = animOptions.easing ?? easeInOutCubic;

  if (!isUndef(customId)) {
    if (isObservable<string>(customId)) {
      customId.bind((val) => (val ? col.registerContentId(val) : undefined));
    } else {
      onUnmounted(col.registerContentId(customId));
    }
  }
  const resolvedId = customId ?? col.contentId;

  const isForceMounted = mapReactive(forceMount ?? col.forceMount, Boolean);

  const isPresent = createValue<boolean>(Boolean(unwrapValue(isForceMounted) || unwrapValue(col.isOpen)), {
    hydrate: false,
  });
  const fullHeight = createValue<number>(0, { hydrate: false });
  const fullWidth = createValue<number>(0, { hydrate: false });
  const height = createValue<number>(0, { hydrate: false });
  const padTopVal = createValue<number>(0, { hydrate: false });
  const padBottomVal = createValue<number>(0, { hydrate: false });
  const isAnimating = createValue<boolean>(false, { hydrate: false });

  const animTarget = wrapValueObject(height, "height");

  const progress = mergeValues(
    () => {
      const th = fullHeight();
      return th > 0 ? Math.min(1, Math.max(0, height() / th)) : 1;
    },
    { parents: [height, fullHeight] },
  );

  const inlineHeight = mergeValues(() => (isAnimating() ? `${height()}px` : ""), { parents: [isAnimating, height] });

  const inlineOverflow = isAnimating.as((anim) => (anim ? "hidden" : ""));

  const inlinePaddingTop = mergeValues(
    () => (isAnimating() && padTopVal() > 0 ? `${progress() * padTopVal()}px` : ""),
    { parents: [isAnimating, progress, padTopVal] },
  );

  const inlinePaddingBottom = mergeValues(
    () => (isAnimating() && padBottomVal() > 0 ? `${progress() * padBottomVal()}px` : ""),
    { parents: [isAnimating, progress, padBottomVal] },
  );

  const dynamicStyles = {
    "--seidr-collapsible-content-height": fullHeight.as((h: number) => (h ? `${h}px` : "")),
    "--seidr-collapsible-content-width": fullWidth.as((w: number) => (w ? `${w}px` : "")),
    height: inlineHeight,
    overflow: inlineOverflow,
    paddingTop: inlinePaddingTop,
    paddingBottom: inlinePaddingBottom,
  } as ReactiveStyleDeclaration;

  const elementProps = {
    id: resolvedId,
    style: mergeStyleProps(dynamicStyles, style),
    ...col.dataset,
    ...rest,
  };

  const contentRef = createRef<SeidrElementTagNameMap[T], Ref<SeidrElementTagNameMap[T]>>();
  let measureFull = () => 0;

  inClient(() => {
    let activeTween: (Promise<void> & { stop: () => void }) | null = null;

    measureFull = () => {
      const contentEl = contentRef();
      if (!contentEl) return 0;

      const prevAnim = contentEl.style.animationName;
      const prevTrans = contentEl.style.transitionDuration;
      const prevHeight = contentEl.style.height;
      const prevOverflow = contentEl.style.overflow;
      const prevPadTop = contentEl.style.paddingTop;
      const prevPadBottom = contentEl.style.paddingBottom;
      const prevHidden = contentEl.hidden;

      contentEl.style.animationName = "none";
      contentEl.style.transitionDuration = "0s";
      contentEl.style.height = "auto";
      contentEl.style.overflow = "visible";
      contentEl.style.paddingTop = "";
      contentEl.style.paddingBottom = "";
      contentEl.hidden = false;

      const measuredHeight = contentEl.offsetHeight || contentEl.scrollHeight;
      const measuredWidth = contentEl.offsetWidth || contentEl.scrollWidth;

      try {
        const comp = window.getComputedStyle(contentEl);
        const pt = parseFloat(comp.paddingTop) || 0;
        const pb = parseFloat(comp.paddingBottom) || 0;
        padTopVal(pt);
        padBottomVal(pb);
      } catch {
        // Safe fallback in test environments without full computed styles
      }

      contentEl.style.animationName = prevAnim;
      contentEl.style.transitionDuration = prevTrans;
      contentEl.style.height = prevHeight;
      contentEl.style.overflow = prevOverflow;
      contentEl.style.paddingTop = prevPadTop;
      contentEl.style.paddingBottom = prevPadBottom;
      contentEl.hidden = prevHidden;

      if (measuredWidth > 0) {
        fullWidth(measuredWidth);
        contentEl.style.setProperty("--seidr-collapsible-content-width", `${measuredWidth}px`);
      }
      if (measuredHeight > 0) {
        fullHeight(measuredHeight);
        contentEl.style.setProperty("--seidr-collapsible-content-height", `${measuredHeight}px`);
      }
      return measuredHeight;
    };

    const unwatchForce = isObservable(isForceMounted)
      ? isForceMounted.watch((forced) => {
          if (forced) {
            isPresent(true);
          } else if (!unwrapValue(col.isOpen) && !isAnimating()) {
            isPresent(false);
          }
        })
      : undefined;

    const unwatchOpen = isObservable(col.isOpen)
      ? col.isOpen.watch((isOpen: boolean) => {
          if (isOpen) {
            // --- OPENING ---
            activeTween?.stop();
            activeTween = null;

            isPresent(true);

            if (!isAnimationEnabled) {
              isAnimating(false);
              measureFull();
              return;
            }

            const currentH = isAnimating() ? height() : 0;
            const targetH = measureFull();

            if (targetH <= 0) {
              isAnimating(false);
              return;
            }

            height(currentH);
            isAnimating(true);

            activeTween = tween(animTarget, "height", targetH, durationMs, easingFn);
            activeTween.then(() => {
              activeTween = null;
              isAnimating(false);
              height(targetH);
            });
          } else {
            // --- CLOSING ---
            activeTween?.stop();
            activeTween = null;

            if (!isAnimationEnabled) {
              isAnimating(false);
              if (!unwrapValue(isForceMounted)) {
                isPresent(false);
              }
              return;
            }

            const contentEl = contentRef();
            const startH = contentEl ? contentEl.offsetHeight || height() : height();
            if (startH <= 0) {
              isAnimating(false);
              if (!unwrapValue(isForceMounted)) {
                isPresent(false);
              }
              return;
            }

            height(startH);
            isAnimating(true);

            activeTween = tween(animTarget, "height", 0, durationMs, easingFn);
            activeTween.then(() => {
              activeTween = null;
              isAnimating(false);
              height(0);
              if (!unwrapValue(col.isOpen) && !unwrapValue(isForceMounted)) {
                isPresent(false);
              }
            });
          }
        })
      : undefined;

    onUnmounted(() => {
      activeTween?.stop();
      unwatchForce?.();
      unwatchOpen?.();
    });
  });

  return Show(isPresent, () => {
    const effectiveRef = isRef(userRef)
      ? composeRefs<SeidrElementTagNameMap[T]>(contentRef, userRef as Ref<SeidrElementTagNameMap[T]>)
      : contentRef;

    inClient(() => {
      onMounted(() => {
        if (unwrapValue(col.isOpen) && !isAnimating()) {
          measureFull();
        }
      });
    });

    return $(
      as,
      {
        hidden: combineReactive([col.isOpen, isAnimating], () => !unwrapValue(col.isOpen) && !isAnimating()),
        dataComponent: DATA_COMPONENT_COLLAPSIBLE,
        dataPart: DATA_PART_CONTENT,
        ...elementProps,
        ref: effectiveRef,
      } as SeidrElementProps<T>,
      children,
    );
  }) as DerivedValue<SeidrElementTagNameMap[T] | null>;
}
