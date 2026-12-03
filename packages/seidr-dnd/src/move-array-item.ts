/**
 * Move an item to its final position in a shallow copy. The operation is non-throwing for valid arrays and handles invalid indices as no-ops.
 * @param items - Source array to read.
 * @param from - Zero-based index of the item to move.
 * @param to - Zero-based index of the item after the move.
 * @returns A reordered array, or the original array for an unchanged or invalid move.
 */
export const moveArrayItem = <T>(items: T[], from: number, to: number): T[] => {
  if (
    !Number.isInteger(from) ||
    !Number.isInteger(to) ||
    from === to ||
    from < 0 ||
    to < 0 ||
    from >= items.length ||
    to >= items.length
  )
    return items;

  const next = [...items];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
};
