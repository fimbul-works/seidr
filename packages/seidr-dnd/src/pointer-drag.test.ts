import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { layoutElement } from "../test/layout.js";
import { createPointerDrag } from "./pointer-drag.js";

/**
 * Create a synthetic pointer event for the drag harness.
 * @param type - Pointer event name.
 * @param init - Overrides for the default primary pointer.
 * @returns A bubbling event that can be dispatched to the handle or document.
 */
const pointer = (type: string, init: PointerEventInit = {}) =>
  new PointerEvent(type, { bubbles: true, pointerId: 7, clientX: 10, clientY: 20, ...init });

describe("createPointerDrag", () => {
  let drag: ReturnType<typeof createPointerDrag>;
  let handle: HTMLDivElement;
  let capture: Set<number>;
  const target = vi.fn<(point: { x: number; y: number }) => number | null>();
  const onFinish = vi.fn();

  beforeEach(() => {
    drag = createPointerDrag();
    handle = layoutElement(10, 20, 50, 25);
    document.body.append(handle);
    capture = new Set<number>();
    Object.assign(handle, {
      setPointerCapture: (id: number) => capture.add(id),
      releasePointerCapture: (id: number) => capture.delete(id),
      hasPointerCapture: (id: number) => capture.has(id),
    });
    target.mockReset().mockReturnValue(0);
    onFinish.mockReset();
  });

  afterEach(() => {
    drag.cancel();
    document.body.replaceChildren();
  });

  it("uses only the active pointer and resolves the final target before running callbacks", () => {
    const calls: string[] = [];
    const move = vi.fn();
    const drop = vi.fn(() => calls.push("drop"));
    onFinish.mockImplementation(() => calls.push("finish"));
    expect(
      drag.start(pointer("pointerdown"), handle, {
        target,
        move,
        drop,
        onFinish,
        overlay: { source: handle },
        end: () => {
          expect(capture.size).toBe(0);
          expect(document.querySelector("[data-drag-overlay]")).toBeNull();
          calls.push("end");
        },
      }),
    ).toBe(true);
    expect(drag.start(pointer("pointerdown"), handle, { target })).toBe(false);
    handle.dispatchEvent(pointer("pointermove", { pointerId: 3 }));
    handle.dispatchEvent(pointer("pointerup", { pointerId: 3 }));
    expect(target).not.toHaveBeenCalled();

    handle.dispatchEvent(pointer("pointermove", { clientX: 35, clientY: 16 }));
    expect(move).toHaveBeenLastCalledWith({ x: 25, y: -4 }, 0);
    expect(document.querySelector<HTMLElement>("[data-drag-overlay]")?.style.translate).toBe("25px -4px");
    document.dispatchEvent(new Event("scroll"));
    expect(move).toHaveBeenCalledTimes(2);

    target.mockReturnValue(2);
    handle.dispatchEvent(pointer("pointerup", { clientX: 70, clientY: 25 }));
    expect(target).toHaveBeenLastCalledWith({ x: 70, y: 25 });
    expect(drop).toHaveBeenCalledWith(2);
    expect(onFinish).toHaveBeenCalledExactlyOnceWith({
      status: "dropped",
      target: 2,
      point: { x: 70, y: 25 },
      delta: { x: 60, y: 5 },
    });
    expect(calls).toEqual(["end", "drop", "finish"]);

    handle.dispatchEvent(pointer("pointermove"));
    document.dispatchEvent(new Event("scroll"));
    expect(move).toHaveBeenCalledTimes(2);
    expect(drag.start(pointer("pointerdown"), handle, { target })).toBe(true);
  });

  it("rejects a secondary button and reports a missed release without dropping", () => {
    const drop = vi.fn();
    target.mockReturnValue(null);
    expect(drag.start(pointer("pointerdown", { button: 2 }), handle, { target, onFinish })).toBe(false);
    expect(capture.size).toBe(0);
    drag.start(pointer("pointerdown"), handle, { target, drop, onFinish });
    handle.dispatchEvent(pointer("pointerup"));
    expect(drop).not.toHaveBeenCalled();
    expect(onFinish).toHaveBeenCalledExactlyOnceWith({
      status: "missed",
      target: null,
      point: { x: 10, y: 20 },
      delta: { x: 0, y: 0 },
    });
  });

  it.each(["Escape", "pointercancel", "lostpointercapture", "blur", "cancel", "detach"])(
    "cleans up exactly once on %s and allows a subsequent drag",
    (reason) => {
      const drop = vi.fn();
      const end = vi.fn();
      drag.start(pointer("pointerdown"), handle, { target, drop, onFinish, end, overlay: { source: handle } });
      if (reason === "Escape") {
        const escape = new KeyboardEvent("keydown", { key: reason, cancelable: true });
        document.dispatchEvent(escape);
        expect(escape.defaultPrevented).toBe(true);
      } else if (reason === "blur") {
        window.dispatchEvent(new Event(reason));
      } else if (reason === "cancel") {
        drag.cancel();
      } else if (reason === "detach") {
        handle.remove();
        document.dispatchEvent(new Event("scroll"));
      } else {
        const receiver = reason === "lostpointercapture" ? document : handle;
        receiver.dispatchEvent(pointer(reason));
      }

      drag.cancel();
      handle.dispatchEvent(pointer("pointerup"));
      expect(end).toHaveBeenCalledTimes(1);
      expect(drop).not.toHaveBeenCalled();
      expect(onFinish).toHaveBeenCalledExactlyOnceWith({
        status: "cancelled",
        target: null,
        point: { x: 10, y: 20 },
        delta: { x: 0, y: 0 },
      });
      expect(capture.size).toBe(0);
      expect(document.querySelector("[data-drag-overlay]")).toBeNull();
      document.body.append(handle);
      expect(drag.start(pointer("pointerdown"), handle, { target })).toBe(true);
    },
  );

  it("leaves a handled Escape alone and accepts a zero-valued drop target", () => {
    const drop = vi.fn();
    drag.start(pointer("pointerdown"), handle, { target, drop, onFinish });
    const escape = new KeyboardEvent("keydown", { key: "Escape", cancelable: true });
    escape.preventDefault();
    document.dispatchEvent(escape);
    expect(onFinish).not.toHaveBeenCalled();
    handle.dispatchEvent(pointer("pointerup"));
    expect(drop).toHaveBeenCalledExactlyOnceWith(0);
    expect(onFinish).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ status: "dropped", target: 0 }));
  });

  it("propagates capture failures and stays available for another drag", () => {
    const error = new DOMException("Pointer is not active", "NotFoundError");
    vi.spyOn(handle, "setPointerCapture").mockImplementationOnce(() => {
      throw error;
    });
    expect(() => drag.start(pointer("pointerdown"), handle, { target, onFinish })).toThrow(error);
    expect(onFinish).not.toHaveBeenCalled();
    expect(drag.start(pointer("pointerdown"), handle, { target })).toBe(true);
  });

  it("releases capture when custom overlay rendering throws", () => {
    const error = new Error("render failed");
    expect(() =>
      drag.start(pointer("pointerdown"), handle, {
        target,
        overlay: {
          source: handle,
          render: () => {
            throw error;
          },
        },
      }),
    ).toThrow(error);
    expect(capture.size).toBe(0);
    expect(drag.start(pointer("pointerdown"), handle, { target })).toBe(true);
  });

  it("reports the final outcome even when application cleanup throws during cancellation", () => {
    const error = new Error("cleanup failed");
    drag.start(pointer("pointerdown"), handle, {
      target,
      onFinish,
      end: () => {
        throw error;
      },
    });
    expect(drag.cancel).toThrow(error);
    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ status: "cancelled" }));
    expect(capture.size).toBe(0);
    expect(drag.start(pointer("pointerdown"), handle, { target })).toBe(true);
  });
});
