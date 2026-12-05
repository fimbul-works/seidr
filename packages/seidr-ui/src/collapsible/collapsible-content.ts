import { isUndef } from "@fimbul-works/hvat";
import {
  $,
  composeRefs,
  createRef,
  createValue,
  getComponentScope,
  inClient,
  isObservable,
  isRef,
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

  if (!getComponentScope()) {
    throw new SeidrError("CollapsibleContent must be used inside a component");
  }

  if (!isUndef(customId)) {
    if (isObservable<string>(customId)) {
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
      const anims = typeof el.getAnimations === "function" ? el.getAnimations() : [];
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

    const unwatchOpen = isObservable(col.isOpen)
      ? col.isOpen.watch((isOpen: boolean) => {
          const el = contentRef();
          const gen = ++animGen;
          const wasAnimating = isAnimating();

          if (suppressMountAnim()) {
            suppressMountAnim(false);
            if (mountRafId !== null) {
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
              // Flush while hidden=true so display:none establishes before-change style for @starting-style.
              void el.offsetHeight;
              isAnimating(true);
              el.hidden = false;
              void el.offsetHeight;
              watchRunningAnimations(el, gen);
            } else {
              void el.offsetHeight;
              watchRunningAnimations(el, gen);
            }
          } else {
            if (!wasAnimating) {
              measureFull();
              isAnimating(true);

              // Snap from `height: auto` to concrete pixel height before transitioning to 0.
              const prevAnim = el.style.animationName;
              const prevTrans = el.style.transitionDuration;
              el.style.animationName = "none";
              el.style.transitionDuration = "0s";
              el.removeAttribute("data-closed");
              el.setAttribute("data-expanded", "");
              void el.offsetHeight;

              el.style.animationName = prevAnim;
              el.style.transitionDuration = prevTrans;
              el.removeAttribute("data-expanded");
              el.setAttribute("data-closed", "");

              void el.offsetHeight;
              watchRunningAnimations(el, gen);
            } else {
              void el.offsetHeight;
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
      if (mountRafId !== null) {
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
