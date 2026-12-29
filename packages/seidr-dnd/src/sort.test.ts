import { expect, it } from "vitest";
import { layoutElement, pixelTranslation } from "../test/layout.js";
import { createSort } from "./sort.js";

it("uses resting centers after the list moves and accepts the surrounding drop zone", () => {
  const list = layoutElement(0, 20, 60, 120);
  const zone = layoutElement(0, 0, 150, 200);
  const items = [layoutElement(0, 20, 60, 40), layoutElement(0, 70, 60, 40)];
  const sort = createSort("y", list, items, 0, { dropZone: zone });
  list.getBoundingClientRect = () => new DOMRect(0, 50, 60, 120);
  list.scrollTop = 15;

  expect(sort.target({ x: 100, y: 80 })).toBe(0); // Equidistant from both resting centers.
  expect(sort.target({ x: 100, y: 81 })).toBe(1);
  expect(sort.target({ x: 150, y: 80 })).toBeNull();
  sort.preview(20, 1);
  expect(items[0].style.translate).toBe(pixelTranslation(0, 5));
  expect(items[1].style.translate).toBe(pixelTranslation(0, -50));
});

it("returns no target for an empty list", () => {
  const list = layoutElement(0, 0, 100, 100);
  const sort = createSort("x", list, [], 0, {});
  expect(sort.target({ x: 10, y: 10 })).toBeNull();
  expect(() => sort.preview(10, null)).not.toThrow();
  expect(() => sort.clear()).not.toThrow();
});
