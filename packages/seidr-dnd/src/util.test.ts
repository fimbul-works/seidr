import { expect, it } from "vitest";
import { layoutElement } from "../test/layout.js";
import { containsPoint } from "./util.js";

it("includes the top and left edges and excludes the bottom and right edges", () => {
  const element = layoutElement(-10, 5, 20, 10);
  expect(containsPoint(element, { x: -10, y: 5 })).toBe(true);
  expect(containsPoint(element, { x: 9.5, y: 14.5 })).toBe(true);
  expect(containsPoint(element, { x: 10, y: 10 })).toBe(false);
  expect(containsPoint(element, { x: 0, y: 15 })).toBe(false);
  expect(containsPoint(element, { x: -11, y: 10 })).toBe(false);
  expect(containsPoint(element, { x: 0, y: 4 })).toBe(false);
});

it("excludes points when the element has no area", () => {
  expect(containsPoint(layoutElement(0, 0, 0, 10), { x: 0, y: 5 })).toBe(false);
});
