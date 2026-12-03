import { createSort } from "./sort.js";
import type { VerticalSort, VerticalSortOptions } from "./types.js";

/**
 * Measure a single column of attached rows in list order and project a vertical reorder.
 * Pass the vertical pointer delta to preview.
 * @param container - Attached element containing the rows.
 * @param rows - Attached, unprojected rows in their current data order.
 * @param from - Zero-based index of the dragged row.
 * @param options - Overlay behavior and optional drop zone.
 * @returns A non-throwing projection with hit testing, preview, and cleanup.
 */
export const createVerticalSort = (
  container: HTMLElement,
  rows: readonly HTMLElement[],
  from: number,
  options: VerticalSortOptions = {},
): VerticalSort => createSort("y", container, rows, from, options);
