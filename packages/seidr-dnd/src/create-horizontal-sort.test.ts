import { expect, it } from "vitest";
import { layoutElement, pixelTranslation } from "../test/layout.js";
import { createHorizontalSort } from "./create-horizontal-sort.js";

it("uses the source width and gap to shift neighbors horizontally", () => {
  const list = layoutElement(10, 20, 200, 40);
  const items = [layoutElement(10, 20, 45, 40), layoutElement(65, 20, 90, 40), layoutElement(165, 20, 30, 40)];
  const sort = createHorizontalSort(list, items, 0, { overlay: true });

  expect(sort.target({ x: 175, y: 21 })).toBe(2);
  sort.preview(100, 2);
  expect(items.map((item) => item.style.translate)).toEqual(["", pixelTranslation(-55, 0), pixelTranslation(-55, 0)]);
  expect(sort.target({ x: 175, y: 60 })).toBeNull();
  sort.clear();
  expect(items.map((item) => item.style.translate)).toEqual(["", "", ""]);
});

it("accounts for scrolling and follows the measured right-to-left order", () => {
  const list = layoutElement(0, 0, 160, 30);
  const items = [layoutElement(105, 0, 50, 30), layoutElement(45, 0, 50, 30), layoutElement(-15, 0, 50, 30)];
  const sort = createHorizontalSort(list, items, 2);
  list.scrollLeft = -30;

  expect(sort.target({ x: 100, y: 15 })).toBe(1);
  sort.preview(15, 0);
  expect(items.map((item) => item.style.translate)).toEqual([
    pixelTranslation(-60, 0),
    pixelTranslation(-60, 0),
    pixelTranslation(-15, 0),
  ]);
});
