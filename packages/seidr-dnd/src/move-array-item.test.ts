import { expect, it } from "vitest";
import { moveArrayItem } from "./move-array-item.js";

it("moves objects in either direction without mutating the input or replacing its items", () => {
  const first = { id: 1 };
  const last = { id: 2 };
  const items = [first, last];
  const moved = moveArrayItem(items, 0, 1);
  expect(moved).not.toBe(items);
  expect(moved[0]).toBe(last);
  expect(moved[1]).toBe(first);
  expect(items).toEqual([first, last]);
  expect(moveArrayItem(moved, 1, 0)).toEqual(items);
});

it.each([
  [0, 0],
  [-1, 0],
  [0, 2],
  [2, 0],
  [0, -1],
  [0.5, 1],
  [0, NaN],
])("returns the original array for an unchanged or invalid move from %s to %s", (from, to) => {
  const items = ["a", "b"];
  expect(moveArrayItem(items, from, to)).toBe(items);
});
