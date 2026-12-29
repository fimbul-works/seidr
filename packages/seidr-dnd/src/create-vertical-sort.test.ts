import { expect, it } from "vitest";
import { layoutElement, pixelTranslation } from "../test/layout.js";
import { createVerticalSort } from "./create-vertical-sort.js";

it("uses vertical displacement and restores existing inline translations", () => {
  const list = layoutElement(0, 0, 40, 100);
  const rows = [layoutElement(0, 0, 40, 25), layoutElement(0, 30, 40, 40)];
  rows[0].style.translate = "2px 3px";
  const sort = createVerticalSort(list, rows, 1);

  expect(sort.target({ x: 20, y: 10 })).toBe(0);
  sort.preview(-20, 0);
  expect(rows.map((row) => row.style.translate)).toEqual([pixelTranslation(0, 45), pixelTranslation(0, -20)]);
  sort.preview(-10, null);
  expect(rows.map((row) => row.style.translate)).toEqual(["2px 3px", pixelTranslation(0, -10)]);
  sort.clear();
  expect(rows.map((row) => row.style.translate)).toEqual(["2px 3px", ""]);
});
