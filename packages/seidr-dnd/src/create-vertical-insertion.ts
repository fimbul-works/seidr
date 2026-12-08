import { isNull, isNullish } from "@fimbul-works/hvat";
import type { Point, VerticalInsertion, VerticalInsertionOptions } from "./types.js";
import { containsPoint } from "./util.js";

/**
 * Measure a vertical list and open a temporary gap while it receives a drag.
 * Recreate the projection if its measured rows change during the gesture.
 * @param options - Drop zone, list container, resting rows, and incoming row height.
 * @returns A non-throwing projection with hit testing, gap styling, and cleanup.
 */
export const createVerticalInsertion = (options: VerticalInsertionOptions): VerticalInsertion => {
  const { zone, list, rows, height } = options;
  const startTop = list.getBoundingClientRect().top;
  const midpoints = rows.map((row) => {
    const { top, height } = row.getBoundingClientRect();
    return top - startTop + height / 2 + list.scrollTop;
  });
  const style = getComputedStyle(list);
  const gap = Number.parseFloat(style.rowGap) || 0;
  const padding = Number.parseFloat(style.paddingBottom) || 0;
  const space = height + (rows.length ? gap : 0);
  const previousPadding = list.style.paddingBottom;
  const previousTranslations = rows.map((row) => row.style.translate);
  let current: number | null = null;

  /**
   * Compare the pointer against resting row midpoints in list coordinates.
   * @param point - Viewport pointer position.
   * @returns An insertion index, the row count for append, or null outside the drop zone.
   */
  const target = (point: Point) => {
    if (!containsPoint(zone, point)) return null;
    const y = point.y - list.getBoundingClientRect().top + list.scrollTop;
    const index = midpoints.findIndex((midpoint) => y < midpoint);
    return index === -1 ? rows.length : index;
  };

  /**
   * Apply an insertion gap and temporarily reserve its height in the list.
   * @param index - Zero-based insertion index or null to restore the resting styles.
   * @returns Nothing.
   */
  const preview = (index: number | null) => {
    if (index === current) return;
    current = index;
    list.style.paddingBottom = isNull(index) ? previousPadding : `${padding + space}px`;
    rows.forEach((row, position) => {
      row.style.translate = !isNull(index) && position >= index ? `0 ${space}px` : previousTranslations[position];
    });
  };

  /**
   * Restore the original padding and translations.
   * @returns Nothing.
   */
  const clear = () => preview(null);

  return { target, preview, clear };
};
