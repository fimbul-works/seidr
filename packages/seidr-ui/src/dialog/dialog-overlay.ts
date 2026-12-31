import {
  $,
  composeRefs,
  createRef,
  type DerivedValue,
  isRef,
  onUnmounted,
  type SeidrChild,
  type SeidrElementProps,
  type SeidrElementTagNameMap,
  SeidrError,
  Transition,
  wrapValue,
} from "@fimbul-works/seidr";
import { DATA_COMPONENT_DIALOG, DATA_PART_OVERLAY } from "../constants.js";
import { composeEventHandlers } from "../utils/events.js";
import type { DialogOverlayProps } from "./types.js";

/**
 * Backdrop overlay that covers the viewport behind the active Dialog.
 */
export function DialogOverlay<T extends keyof SeidrElementTagNameMap = "div">(
  props: DialogOverlayProps<T> = {} as DialogOverlayProps<T>,
  children?: SeidrChild,
): DerivedValue<SeidrElementTagNameMap[T] | null> {
  const {
    as = "div" as T,
    instance: dialog,
    dataComponent = DATA_COMPONENT_DIALOG,
    ref: userRef,
    onpointerdown: userOnPointerDown,
    ...rest
  } = props;

  if (!dialog) {
    throw new SeidrError("DialogOverlay requires an instance coordinator");
  }

  const handlePointerDown = composeEventHandlers<PointerEvent>(userOnPointerDown, (e) => {
    if (e.target === e.currentTarget) {
      // Prevent accidental text selection when clicking overlay
      e.preventDefault();
    }
  });

  const renderOverlay = (): SeidrElementTagNameMap[T] => {
    const internalRef = createRef<HTMLElement>();
    const mergedRef = isRef(userRef) ? composeRefs(internalRef, userRef) : internalRef;

    let mountedEl: HTMLElement | null = null;
    internalRef.bind((el) => {
      if (el) {
        mountedEl = el;
        dialog.overlayRef(el);
      }
    });

    onUnmounted(() => {
      if (mountedEl && dialog.overlayRef() === mountedEl) {
        dialog.overlayRef(null);
      }
    });

    return $(
      as,
      {
        ref: mergedRef,
        ariaHidden: "true",
        dataComponent,
        dataPart: DATA_PART_OVERLAY,
        ...dialog.dataset,
        onpointerdown: handlePointerDown,
        ...rest,
      } as SeidrElementProps<T>,
      children,
    );
  };

  return Transition(wrapValue(dialog.isOpen), renderOverlay) as DerivedValue<SeidrElementTagNameMap[T] | null>;
}
