import type { PointerDragOverlay } from "./types.js";

/**
 * Mount a fixed, pointer-transparent preview anchored to the source's viewport rectangle.
 * @param options - Attached source element and optional preview renderer.
 * @returns The mounted wrapper. Its caller owns movement and removal.
 * @throws Propagates an error from the custom renderer or a DOM error when mounting the preview fails.
 */
export const createOverlay = (options: PointerDragOverlay): HTMLDivElement => {
  const { source, render } = options;
  const { left, top, width } = source.getBoundingClientRect();
  const doc = source.ownerDocument;
  const wrapper = doc.createElement("div");
  const content = render?.() ?? (source.cloneNode(true) as HTMLElement);
  if (!render) {
    content.removeAttribute("id");
    for (const element of content.querySelectorAll("[id]")) element.removeAttribute("id");
  }
  wrapper.dataset.dragOverlay = "";
  wrapper.inert = true;
  wrapper.setAttribute("aria-hidden", "true");
  Object.assign(wrapper.style, {
    position: "fixed",
    pointerEvents: "none",
    margin: "0",
    left: `${left}px`,
    top: `${top}px`,
    width: `${width}px`,
    zIndex: "2147483647",
  });
  wrapper.append(content);
  doc.body.append(wrapper);
  return wrapper;
};
