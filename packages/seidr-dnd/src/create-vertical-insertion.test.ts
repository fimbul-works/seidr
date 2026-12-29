import { expect, it, onTestFinished } from "vitest";
import { layoutElement, pixelTranslation } from "../test/layout.js";
import { createVerticalInsertion } from "./create-vertical-insertion.js";

it("opens and moves an insertion gap while preserving resting hit testing and original styles", () => {
  const zone = layoutElement(0, 0, 100, 200);
  const list = layoutElement(0, 10, 100, 75);
  document.body.append(list);
  onTestFinished(() => list.remove());
  const rows = [layoutElement(0, 10, 100, 20), layoutElement(0, 37, 100, 30)];
  list.style.rowGap = "7px";
  list.style.paddingBottom = "5px";
  rows[1].style.translate = "1px 2px";
  const insertion = createVerticalInsertion({ zone, list, rows, height: 40 });

  expect(insertion.target({ x: 5, y: 19 })).toBe(0);
  expect(insertion.target({ x: 5, y: 20 })).toBe(1);
  expect(insertion.target({ x: 5, y: 100 })).toBe(2);
  expect(insertion.target({ x: 100, y: 19 })).toBeNull();
  insertion.preview(0);
  expect(list.style.paddingBottom).toBe("52px");
  expect(rows.map((row) => row.style.translate)).toEqual([pixelTranslation(0, 47), pixelTranslation(0, 47)]);
  expect(insertion.target({ x: 5, y: 20 })).toBe(1);
  insertion.preview(1);
  expect(rows.map((row) => row.style.translate)).toEqual(["", pixelTranslation(0, 47)]);
  insertion.preview(2);
  expect(rows.map((row) => row.style.translate)).toEqual(["", "1px 2px"]);
  expect(list.style.paddingBottom).toBe("52px");
  insertion.clear();
  expect(list.style.paddingBottom).toBe("5px");
  expect(rows[1].style.translate).toBe("1px 2px");
});

it("uses the current scroll position and creates space in an empty list", () => {
  const list = layoutElement(0, 0, 100, 100);
  document.body.append(list);
  onTestFinished(() => list.remove());
  const rows = [layoutElement(0, 0, 100, 30)];
  const populated = createVerticalInsertion({ zone: list, list, rows, height: 20 });
  list.scrollTop = 10;
  expect(populated.target({ x: 5, y: 5 })).toBe(1);

  list.style.rowGap = "8px";
  const empty = createVerticalInsertion({ zone: list, list, rows: [], height: 20 });
  expect(empty.target({ x: 5, y: 5 })).toBe(0);
  empty.preview(0);
  expect(list.style.paddingBottom).toBe("20px");
  empty.preview(null);
  expect(list.style.paddingBottom).toBe("");
});
