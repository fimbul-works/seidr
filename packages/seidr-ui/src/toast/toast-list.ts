import {
  $,
  composeRefs,
  createRef,
  createValue,
  inClient,
  isRef,
  isValue,
  List,
  onUnmounted,
  type Ref,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  unwrapValue,
  type Value,
} from "@fimbul-works/seidr";
import { DATA_PART_LIST } from "../constants.js";
import type { ReadableObservableValue } from "../utils/collection.js";
import { contains, getActiveElement, getOwnerDocument, getOwnerWindow } from "../utils/dom.js";
import { composeEventHandlers } from "../utils/events.js";
import { focusWithoutScrolling } from "../utils/focus-without-scrolling.js";
import type { ToastConfig, ToastListProps } from "./types.js";

/**
 * Adapts a read-only or mutable array observable into a `Value<readonly T[]>` accepted by Seidr Core's `List`
 * without unsafe type assertions.
 */
function toListObservable<T>(source: ReadableObservableValue<readonly T[]>): Value<readonly T[]> {
  if (isValue<readonly T[]>(source)) {
    return source;
  }
  const state = createValue<readonly T[]>(source(), { hydrate: false });
  source.watch((next) => {
    state(next);
  });
  return state;
}

/**
 * Ordered list (`<ol>`) containing all rendered toasts in a ToastRegion.
 */
export function ToastList<T extends keyof SeidrElementTagNameMap = "ol">(
  props: ToastListProps<T> = {},
  children?: SeidrChild,
): SeidrElementTagNameMap[T] {
  const {
    as = "ol" as T,
    instance: region,
    id: customId,
    ref: userRef,
    tabIndex = -1,
    dataComponent,
    onfocusin: userOnFocusIn,
    onfocusout: userOnFocusOut,
    onpointermove: userOnPointerMove,
    onpointerleave: userOnPointerLeave,
    ...rest
  } = props;

  if (!region) {
    throw new SeidrError("ToastList requires a ToastRegion instance coordinator");
  }

  const listRef = createRef<SeidrElementTagNameMap[T], Ref<SeidrElementTagNameMap[T]>>();
  const effectiveRef = isRef<SeidrElementTagNameMap[T]>(userRef)
    ? composeRefs<SeidrElementTagNameMap[T]>(listRef, userRef)
    : listRef;

  if (isRef(userRef)) {
    onUnmounted(() => {
      userRef(null);
    });
  }

  const handleFocusIn = composeEventHandlers<FocusEvent>(userOnFocusIn, () => {
    if (unwrapValue(region.pauseOnInteraction) && !region.isPaused()) {
      region.pauseAllTimer();
    }
  });

  const handleFocusOut = composeEventHandlers<FocusEvent>(userOnFocusOut, (e) => {
    if (!contains(listRef(), e.relatedTarget as Node | null)) {
      region.resumeAllTimer();
    }
  });

  const handlePointerMove = composeEventHandlers<PointerEvent>(userOnPointerMove, () => {
    if (unwrapValue(region.pauseOnInteraction) && !region.isPaused()) {
      region.pauseAllTimer();
    }
  });

  const handlePointerLeave = composeEventHandlers<PointerEvent>(userOnPointerLeave, () => {
    const currentListEl = listRef();
    if (!contains(currentListEl, getActiveElement(currentListEl))) {
      region.resumeAllTimer();
    }
  });

  const renderedList = List<ToastConfig, number>(
    toListObservable(region.toasts),
    (toast) => toast.id,
    (toastVal) => {
      const initialCfg = toastVal();
      const renderedToast = createValue<SeidrChild>(
        initialCfg.toastComponent({
          toastId: initialCfg.id,
          region,
        }),
        { hydrate: false },
      );

      toastVal.watch((cfg, prevCfg) => {
        if (cfg.toastComponent !== prevCfg.toastComponent) {
          renderedToast(
            cfg.toastComponent({
              toastId: cfg.id,
              region,
            }),
          );
        }
      });

      return renderedToast;
    },
    "ToastRegionList",
  );

  const el = $<T>(
    as,
    {
      ...rest,
      id: customId ?? region.generateId("list"),
      ref: effectiveRef,
      tabIndex,
      dataComponent: dataComponent ?? region.dataComponent,
      dataPart: DATA_PART_LIST,
      onpointermove: handlePointerMove,
      onpointerleave: handlePointerLeave,
    } as SeidrElementProps<T>,
    [renderedList, children],
  );

  inClient(() => {
    const doc = getOwnerDocument(el);
    const win = getOwnerWindow(el);

    el.addEventListener("focusin", handleFocusIn as EventListener);
    el.addEventListener("focusout", handleFocusOut as EventListener);

    const onKeyDown = (event: KeyboardEvent) => {
      if (region.hotkey.length === 0) return;
      const isHotkeyPressed = region.hotkey.every((key) => {
        if (key === "altKey") return event.altKey;
        if (key === "ctrlKey") return event.ctrlKey;
        if (key === "metaKey") return event.metaKey;
        if (key === "shiftKey") return event.shiftKey;
        return event.code === key;
      });
      if (isHotkeyPressed) {
        focusWithoutScrolling(el);
      }
    };

    const onWindowBlur = () => {
      if (unwrapValue(region.pauseOnPageIdle)) {
        region.pauseAllTimer();
      }
    };

    const onWindowFocus = () => {
      if (unwrapValue(region.pauseOnPageIdle)) {
        region.resumeAllTimer();
      }
    };

    doc.addEventListener("keydown", onKeyDown);
    win.addEventListener("blur", onWindowBlur);
    win.addEventListener("focus", onWindowFocus);

    onUnmounted(() => {
      el.removeEventListener("focusin", handleFocusIn as EventListener);
      el.removeEventListener("focusout", handleFocusOut as EventListener);
      doc.removeEventListener("keydown", onKeyDown);
      win.removeEventListener("blur", onWindowBlur);
      win.removeEventListener("focus", onWindowFocus);
    });
  });

  return el;
}
