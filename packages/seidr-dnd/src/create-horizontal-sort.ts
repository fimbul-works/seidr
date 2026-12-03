import { createSort } from "./sort.js";
import type { HorizontalSort, HorizontalSortOptions } from "./types.js";

/**
 * Measure a single row of attached items in list order and project a horizontal reorder.
 * Pass the horizontal pointer delta to preview. The container can scroll horizontally.
 * @param container - Attached element containing the items.
 * @param items - Attached, unprojected items in their current data order.
 * @param from - Zero-based index of the dragged item.
 * @param options - Overlay behavior and optional drop zone.
 * @returns A non-throwing projection with hit testing, preview, and cleanup.
 */
export const createHorizontalSort = (
  container: HTMLElement,
  items: readonly HTMLElement[],
  from: number,
  options: HorizontalSortOptions = {},
): HorizontalSort => createSort("x", container, items, from, options);
