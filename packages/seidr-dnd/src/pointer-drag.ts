import { isNull } from "@fimbul-works/hvat";
import { createOverlay } from "./create-overrlay.js";
import type { Point, PointerDrag, PointerDragOptions, PointerDragOutcome, PointerDragResult } from "./types.js";

/**
 * Track one pointer session per coordinator, with Escape and native cancellation support.
 * @returns An idle coordinator with start and cancel methods. Factory creation is non-throwing.
 */
export const createPointerDrag = (): PointerDrag => {
  let stop: (() => void) | undefined;

  /**
   * Capture the primary pointer and set up gesture listeners and the optional overlay.
   * @param event - Pointer-down event used to establish the pointer ID and origin.
   * @param handle - Attached element that receives pointer capture.
   * @param options - Target resolver, lifecycle callbacks, and optional overlay.
   * @returns True when tracking starts, or false when busy or given a non-primary button.
   * @throws A DOMException when pointer capture fails or an error from overlay creation.
   */
  const start = <Target>(event: PointerEvent, handle: HTMLElement, options: PointerDragOptions<Target>) => {
    if (stop || event.button !== 0) return false;

    const { pointerId, clientX, clientY } = event;
    const doc = handle.ownerDocument;
    const win = doc.defaultView;
    let point: Point = { x: clientX, y: clientY };
    /**
     * Calculate movement from the original pointer-down position.
     * @returns Signed displacement in viewport CSS pixels.
     */
    const delta = (): Point => ({ x: point.x - clientX, y: point.y - clientY });
    let overlay: HTMLElement | undefined;

    /**
     * Refresh the preview and resolve the current hover target after motion or scrolling.
     * @returns Nothing.
     * @throws Propagates errors from the target resolver, move callback, or cancellation callbacks.
     */
    const update = () => {
      if (!handle.isConnected) {
        cancel();
        return;
      }
      const offset = delta();
      if (overlay) overlay.style.translate = `${offset.x}px ${offset.y}px`;
      options.move?.(offset, options.target(point));
    };
    /**
     * Update the gesture position for the tracked pointer.
     * @param next - Pointer-move event from the handle.
     * @returns Nothing.
     * @throws Propagates errors from the hover update.
     */
    const move = (next: PointerEvent) => {
      if (next.pointerId !== pointerId) return;
      point = { x: next.clientX, y: next.clientY };
      update();
    };
    /**
     * Resolve the final target and finish the gesture at the tracked pointer's release position.
     * @param next - Pointer-up event from the handle.
     * @returns Nothing.
     * @throws Propagates errors from the target resolver, pointer capture release, or finish callbacks.
     */
    const up = (next: PointerEvent) => {
      if (next.pointerId !== pointerId) return;
      point = { x: next.clientX, y: next.clientY };
      if (!handle.isConnected) {
        cancel();
        return;
      }
      const target = options.target(point);
      finish(isNull(target) ? { status: "missed", target: null } : { status: "dropped", target });
    };
    /**
     * Cancel on a native cancellation or capture loss for the tracked pointer.
     * @param next - Pointer-cancel or lost-pointer-capture event.
     * @returns Nothing.
     * @throws Propagates errors from pointer capture release or finish callbacks.
     */
    const cancelPointer = (next: PointerEvent) => {
      if (next.pointerId === pointerId) cancel();
    };
    /**
     * Cancel on an Escape key that has not already been handled.
     * @param next - Key-down event from the document.
     * @returns Nothing.
     * @throws Propagates errors from pointer capture release or finish callbacks.
     */
    const handleEscape = (next: KeyboardEvent) => {
      if (next.key !== "Escape" || next.defaultPrevented) return;
      next.preventDefault();
      cancel();
    };
    /**
     * Finish this gesture with a cancelled result and its last known pointer position.
     * @returns Nothing.
     * @throws Propagates errors from pointer capture release or finish callbacks.
     */
    const cancel = () => finish({ status: "cancelled", target: null });
    /**
     * Release gesture resources before reporting the outcome to the application.
     * @param outcome - Terminal status and resolved target, if any.
     * @returns Nothing.
     * @throws Propagates errors from pointer capture release or finish callbacks.
     */
    const finish = (outcome: PointerDragOutcome<Target>) => {
      if (stop !== cancel) return;
      stop = undefined;
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", up);
      handle.removeEventListener("pointercancel", cancelPointer);
      doc.removeEventListener("lostpointercapture", cancelPointer, true);
      doc.removeEventListener("keydown", handleEscape);
      doc.removeEventListener("scroll", update, true);
      win?.removeEventListener("blur", cancel);
      if (handle.hasPointerCapture(pointerId)) handle.releasePointerCapture(pointerId);
      overlay?.remove();
      const result: PointerDragResult<Target> = { ...outcome, point, delta: delta() };
      try {
        options.end?.();
        if (result.status === "dropped") options.drop?.(result.target);
      } finally {
        options.onFinish?.(result);
      }
    };

    handle.setPointerCapture(pointerId);
    try {
      if (options.overlay) overlay = createOverlay(options.overlay);
    } catch (error) {
      if (handle.hasPointerCapture(pointerId)) handle.releasePointerCapture(pointerId);
      throw error;
    }
    stop = cancel;
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", up);
    handle.addEventListener("pointercancel", cancelPointer);
    doc.addEventListener("lostpointercapture", cancelPointer, true);
    doc.addEventListener("keydown", handleEscape);
    doc.addEventListener("scroll", update, true);
    win?.addEventListener("blur", cancel);
    return true;
  };

  /**
   * Cancel the active gesture, if present.
   * @returns Nothing.
   * @throws Propagates errors from pointer capture release or finish callbacks.
   */
  const cancel = () => stop?.();

  return { start, cancel };
};
