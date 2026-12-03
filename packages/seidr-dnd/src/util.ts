import type { Point } from "./types.js";

/**
 * Test the current border box using inclusive left/top and exclusive right/bottom edges.
 * @param element - Element whose bounding rectangle defines the hit area.
 * @param point - Position in viewport CSS pixels.
 * @returns Whether the point is inside the border box. The comparison is non-throwing.
 */
export const containsPoint = (element: Element, point: Point): boolean => {
  const { x, y } = point;
  const { left, right, top, bottom } = element.getBoundingClientRect();
  return x >= left && x < right && y >= top && y < bottom;
};
