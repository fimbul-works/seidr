import { isNull } from "@fimbul-works/hvat";
import { AXES } from "./constants.js";
import type { Point, SortOptions, SortProjection } from "./types.js";
import { containsPoint } from "./util.js";

/**
 * Measure resting item geometry and create an axis-specific reorder projection.
 * @param axis - Viewport coordinate and scroll axis used for the sort.
 * @param container - Attached layout container used to track position and scrolling.
 * @param items - Attached items in current data order before applying a projection.
 * @param from - Zero-based index of the dragged item.
 * @param options - Overlay behavior and optional drop zone.
 * @returns A non-throwing projection with hit testing, preview, and cleanup.
 */
export const createSort = (
  axis: keyof typeof AXES,
  container: HTMLElement,
  items: readonly HTMLElement[],
  from: number,
  options: SortOptions,
): SortProjection => {
  const { overlay = false, dropZone = container } = options;
  const { start, end, size, scroll } = AXES[axis];
  const startScroll = container[scroll];
  const startPosition = container.getBoundingClientRect()[start];
  /**
   * Account for container movement and scrolling since measurement.
   * @returns The amount to add to a current pointer coordinate along the sort axis.
   */
  const restingOffset = () =>
    startPosition - container.getBoundingClientRect()[start] + container[scroll] - startScroll;
  const translations = items.map((item) => item.style.translate);
  const slots = items.map((item) => item.getBoundingClientRect());
  const centers = slots.map((slot) => slot[start] + slot[size] / 2);

  const source = slots[from];
  const neighbor = slots[from + 1] ?? slots[from - 1];
  const gap = source && neighbor ? Math.max(neighbor[start] - source[end], source[start] - neighbor[end]) : 0;
  const direction = Math.sign((centers[from + 1] ?? centers[from]) - (centers[from - 1] ?? centers[from]));
  const extent = source ? (source[size] + gap) * direction : 0;
  /**
   * Format a translation along the sort axis.
   * @param offset - Signed displacement in CSS pixels.
   * @returns A CSS translate value with zero displacement on the perpendicular axis.
   */
  const translate = (offset: number) => (axis === "x" ? `${offset}px 0` : `0 ${offset}px`);

  /**
   * Compare a viewport position with the resting item centers.
   * @param point - Current viewport pointer position.
   * @returns The nearest index, or null for an empty list or a point outside the drop zone.
   */
  const target = (point: Point): number | null => {
    if (!centers.length || !containsPoint(dropZone, point)) return null;

    const position = point[axis] + restingOffset();
    let nearest = 0;
    for (let index = 1; index < centers.length; index++) {
      if (Math.abs(position - centers[index]) < Math.abs(position - centers[nearest])) nearest = index;
    }
    return nearest;
  };

  /**
   * Shift neighbors toward the source slot and translate the source when it serves as the preview.
   * @param delta - Signed pointer displacement along the sort axis in CSS pixels.
   * @param to - Proposed final index or null to reset the other items.
   * @returns Nothing.
   */
  const preview = (delta: number, to: number | null) => {
    const sourceOffset = overlay ? 0 : delta + restingOffset();
    items.forEach((item, index) => {
      let offset = 0;
      if (index === from) offset = sourceOffset;
      else if (!isNull(to) && index > from && index <= to) offset = -extent;
      else if (!isNull(to) && index < from && index >= to) offset = extent;
      item.style.translate = offset === 0 ? translations[index] : translate(offset);
    });
  };

  /**
   * Restore each measured item's original inline translation.
   * @returns Nothing.
   */
  const clear = () => {
    items.forEach((item, index) => {
      item.style.translate = translations[index];
    });
  };

  return { target, preview, clear };
};
