/**
 * Create a DOM element with geometry controlled by the test.
 * @param left - Left edge in viewport pixels.
 * @param top - Top edge in viewport pixels.
 * @param width - Border-box width in pixels.
 * @param height - Border-box height in pixels.
 * @returns A detached element with the supplied border box.
 */
export const layoutElement = (left: number, top: number, width: number, height: number): HTMLDivElement => {
  const element = document.createElement("div");
  element.getBoundingClientRect = () => new DOMRect(left, top, width, height);
  return element;
};
