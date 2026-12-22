import { isFn, isNull, isUndef } from "@fimbul-works/hvat";
import {
  $,
  composeRefs,
  createRef,
  createValue,
  inClient,
  isRef,
  isValue,
  mergeStyleProps,
  onMounted,
  onUnmounted,
  type ReactiveStyleDeclaration,
  type Ref,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  unwrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_COLLAPSIBLE, DATA_PART_CONTENT } from "../constants.js";
import { forceReflow } from "../utils/dom.js";
import { combineReactive, toDataAttr } from "../utils/reactive.js";
import type { UseCollapsibleResult } from "./types.js";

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
}

export type CollapsibleContentProps<T extends keyof SeidrElementTagNameMap = "div"> = CollapsibleContentOptions<T> &
  Omit<SeidrElementProps<T>, "forceMount">;

/**
 * Contains the content to be rendered for the collapsible region.
 * Stays mounted in the DOM and exposes element-scoped `--seidr-collapsible-content-height`
 * and `--seidr-collapsible-content-width` CSS variables alongside `data-animating` for
 * CSS transitions (`@starting-style`) and keyframe animations.
 */
export function CollapsibleContent<T extends keyof SeidrElementTagNameMap = "div">(
  props: CollapsibleContentProps<T>,
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const { as = "div" as T, instance: col, id: customId, ref: userRef, style, ...rest } = props;

  if (!col) {
    throw new SeidrError("CollapsibleContent requires an instance coordinator");
  }

  if (!isUndef(customId)) {
    if (isValue<string>(customId)) {
      customId.bind((val) => (val ? col.registerContentId(val) : undefined));
    } else {
      onUnmounted(col.registerContentId(customId));
    }
  }
  const resolvedId = customId ?? col.contentId;

  const fullHeight = createValue<number>(0, { hydrate: false });
  const fullWidth = createValue<number>(0, { hydrate: false });
  const isAnimating = createValue<boolean>(false, { hydrate: false });
  const suppressMountAnim = createValue<boolean>(false, { hydrate: false });

  const dynamicStyles: ReactiveStyleDeclaration = {
    "--seidr-collapsible-content-height": fullHeight.as((h: number) => (h ? `${h}px` : "")),
    "--seidr-collapsible-content-width": fullWidth.as((w: number) => (w ? `${w}px` : "")),
    animationName: suppressMountAnim.as((s) => (s ? "none" : "")),
    transitionDuration: suppressMountAnim.as((s) => (s ? "0s" : "")),
  };

  const contentRef = createRef<SeidrElementTagNameMap[T], Ref<SeidrElementTagNameMap[T]>>();
  const effectiveRef = isRef(userRef)
    ? composeRefs<SeidrElementTagNameMap[T]>(contentRef, userRef as Ref<SeidrElementTagNameMap[T]>)
    : contentRef;

  // Register client animation listeners BEFORE `$()` so `col.isOpen.watch` runs
  // after `col.dataset` updates `data-expanded`/`data-closed` and before `hidden` settles.
  inClient(() => {
    if (unwrapValue(col.isOpen)) {
      suppressMountAnim(true);
    }

    let animGen = 0;
    let mountRafId: number | null = null;

    /**
     * Measures the panel's natural expanded height and width so CSS transitions can target
     * concrete pixel lengths (`--seidr-collapsible-content-height` / `-width`).
     *
     * Temporarily disables animations/transitions, forces `height: auto`, `overflow: visible`,
     * `hidden = false`, and `data-expanded`, then reads `offsetHeight || scrollHeight` and
     * `offsetWidth || scrollWidth` to trigger layout calculation before restoring the element's
     * prior inline styles, data attributes, and `hidden` state.
     *
     * Side effect: reading `offsetHeight` while temporarily unhidden commits a visible,
     * full-height layout box in the browser. When opening from a hidden state, callers must
     * call `forceReflow(el)` again while `hidden = true` before unhiding so `@starting-style`
     * still triggers.
     */
    const measureFull = () => {
      const el = contentRef();
      if (!el) return;

      const prevAnim = el.style.animationName;
      const prevTrans = el.style.transitionDuration;
      const prevHeight = el.style.height;
      const prevOverflow = el.style.overflow;
      const prevHidden = el.hidden;
      const hadClosed = el.hasAttribute("data-closed");
      const hadExpanded = el.hasAttribute("data-expanded");

      el.style.animationName = "none";
      el.style.transitionDuration = "0s";
      el.style.height = "auto";
      el.style.overflow = "visible";
      el.hidden = false;

      if (hadClosed) {
        el.removeAttribute("data-closed");
        el.setAttribute("data-expanded", "");
      }

      const measuredHeight = el.offsetHeight || el.scrollHeight;
      const measuredWidth = el.offsetWidth || el.scrollWidth;

      if (hadClosed) {
        el.setAttribute("data-closed", "");
      } else {
        el.removeAttribute("data-closed");
      }
      if (hadExpanded) {
        el.setAttribute("data-expanded", "");
      } else {
        el.removeAttribute("data-expanded");
      }

      el.style.animationName = prevAnim;
      el.style.transitionDuration = prevTrans;
      el.style.height = prevHeight;
      el.style.overflow = prevOverflow;
      el.hidden = prevHidden;

      if (measuredWidth > 0) {
        fullWidth(measuredWidth);
        el.style.setProperty("--seidr-collapsible-content-width", `${measuredWidth}px`);
      }
      if (measuredHeight > 0) {
        fullHeight(measuredHeight);
        el.style.setProperty("--seidr-collapsible-content-height", `${measuredHeight}px`);
      }
    };

    const watchRunningAnimations = (el: HTMLElement, gen: number) => {
      // Flush pending DOM/style mutations (`hidden`, `data-expanded`, `data-closed`, `data-animating`)
      // so newly triggered CSS transitions/animations start immediately and appear in `getAnimations()`.
      forceReflow(el);
      const anims = isFn(el.getAnimations) ? el.getAnimations() : [];
      if (anims.length === 0) {
        isAnimating(false);
        return;
      }

      Promise.allSettled(anims.map((a) => a.finished)).then(() => {
        if (gen === animGen) {
          isAnimating(false);
        }
      });
    };

    const unwatchOpen = isValue(col.isOpen)
      ? col.isOpen.watch((isOpen: boolean) => {
          const el = contentRef();
          const gen = ++animGen;
          const wasAnimating = isAnimating();

          if (suppressMountAnim()) {
            suppressMountAnim(false);
            if (!isNull(mountRafId)) {
              cancelAnimationFrame(mountRafId);
              mountRafId = null;
            }
          }

          if (!el) {
            isAnimating(false);
            return;
          }

          if (isOpen) {
            if (!wasAnimating) {
              measureFull();
              // Flush while hidden=true to commit `display: none` and discard the temporary visible
              // layout box from `measureFull()`, ensuring `@starting-style` triggers on reveal.
              forceReflow(el);
              isAnimating(true);
              el.hidden = false;
              watchRunningAnimations(el, gen);
            } else {
              // Mid-animation reversal transitions directly from the current interpolated height.
              watchRunningAnimations(el, gen);
            }
          } else {
            if (!wasAnimating) {
              measureFull();
              isAnimating(true);

              // Snap from `height: auto` to the concrete measured pixel height (active while
              // `data-animating` suppresses `height: auto`) before transitioning to 0 so closing
              // animates even in browsers without `interpolate-size: allow-keywords`.
              const prevAnim = el.style.animationName;
              const prevTrans = el.style.transitionDuration;
              el.style.animationName = "none";
              el.style.transitionDuration = "0s";
              el.removeAttribute("data-closed");
              el.setAttribute("data-expanded", "");
              forceReflow(el);

              el.style.animationName = prevAnim;
              el.style.transitionDuration = prevTrans;
              el.removeAttribute("data-expanded");
              el.setAttribute("data-closed", "");

              watchRunningAnimations(el, gen);
            } else {
              watchRunningAnimations(el, gen);
            }
          }
        })
      : undefined;

    onMounted(() => {
      if (unwrapValue(col.isOpen)) {
        measureFull();
        mountRafId = requestAnimationFrame(() => {
          mountRafId = null;
          suppressMountAnim(false);
        });
      }
    });

    onUnmounted(() => {
      animGen++;
      if (!isNull(mountRafId)) {
        cancelAnimationFrame(mountRafId);
        mountRafId = null;
      }
      unwatchOpen?.();
    });
  });

  return $(
    as,
    {
      id: resolvedId,
      hidden: combineReactive([col.isOpen, isAnimating], () => !unwrapValue(col.isOpen) && !isAnimating()),
      dataComponent: DATA_COMPONENT_COLLAPSIBLE,
      dataPart: DATA_PART_CONTENT,
      dataAnimating: toDataAttr(isAnimating),
      style: mergeStyleProps(dynamicStyles, style),
      ...col.dataset,
      ...rest,
      ref: effectiveRef,
    } as SeidrElementProps<T>,
    children,
  );
}
