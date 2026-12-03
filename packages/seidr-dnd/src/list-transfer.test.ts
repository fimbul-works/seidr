import { $, createComponent, createValue, List, mount, onUnmounted } from "@fimbul-works/seidr";
import { afterEach, expect, it, vi } from "vitest";
import { createListTransfer } from "./list-transfer.js";

const unmounts: (() => void)[] = [];

afterEach(() => {
  unmounts.splice(0).forEach((unmount) => unmount());
  document.body.replaceChildren();
});

/**
 * Mount two real Seidr Lists with shared transfer slots.
 * @returns The mounted lists, writable data, and transfer coordinator.
 */
const mountLists = () => {
  const left = createValue([0, 1]);
  const right = createValue([2]);
  const removed = vi.fn();
  const Tile = createComponent<{ item: number }>(({ item }) => {
    const count = createValue(0);
    onUnmounted(() => removed(item));
    return $("button", { onclick: () => count((value) => value + 1) }, count);
  });
  const transfer = createListTransfer(
    (item: number) => item,
    (item) => Tile({ item }),
  );
  const root = document.createElement("main");
  document.body.append(root);
  unmounts.push(
    mount(
      () =>
        $(
          "div",
          [left, right].map((items) =>
            $(
              "ul",
              List(
                items,
                (item) => item,
                (item) => transfer.slot(item, (child) => $("li", child)),
              ),
            ),
          ),
        ),
      root,
    ),
  );
  const [leftList, rightList] = Array.from(root.querySelectorAll("ul"));
  return { left, right, leftList, rightList, transfer, removed };
};

it("transfers the original component at an explicit index and retains its local state", () => {
  const { left, right, leftList, rightList, transfer, removed } = mountLists();
  const tile = leftList.querySelector("button");
  tile?.click();

  expect(transfer.move(0, left, right, 0)).toBe(true);
  expect(left()).toEqual([1]);
  expect(right()).toEqual([0, 2]);
  expect(rightList.firstElementChild?.firstElementChild).toBe(tile);
  expect(tile?.textContent).toBe("1");
  expect(removed).not.toHaveBeenCalled();

  expect(transfer.move(0, right, left)).toBe(true);
  expect(left()).toEqual([1, 0]);
  expect(leftList.lastElementChild?.firstElementChild).toBe(tile);
  left([1]);
  expect(removed).toHaveBeenCalledExactlyOnceWith(0);
});

it("rejects invalid indices, missing keys, and moves to the same list", () => {
  const { left, right, transfer } = mountLists();
  const source = left();
  const destination = right();
  for (const index of [-1, 0.5, 2]) expect(transfer.move(0, left, right, index)).toBe(false);
  expect(transfer.move(10, left, right)).toBe(false);
  expect(transfer.move(0, left, left)).toBe(false);
  expect(left()).toBe(source);
  expect(right()).toBe(destination);
});

it("rolls back insertion into a value with no mounted destination slot and can retry", () => {
  const { left, right, leftList, transfer } = mountLists();
  const unattached = createValue<number[]>([]);
  const tile = leftList.querySelector("button");
  expect(transfer.move(0, left, unattached)).toBe(false);
  expect(unattached()).toEqual([]);
  expect(left()).toEqual([0, 1]);
  expect(leftList.querySelector("button")).toBe(tile);
  expect(transfer.move(0, left, right)).toBe(true);
});

it("rejects an existing destination key and throws if a slot has no owning scope", () => {
  const { left, transfer } = mountLists();
  const duplicate = createValue([0]);
  expect(transfer.move(0, left, duplicate)).toBe(false);
  expect(() => transfer.slot(createValue(3), () => document.createElement("li"))).toThrow(
    "A transfer slot must be rendered inside a List item",
  );
});

it("reports duplicate live keys within the group", () => {
  const { transfer } = mountLists();
  const root = document.createElement("main");
  document.body.append(root);
  const duplicate = createComponent(() => {
    expect(() => transfer.slot(createValue(0), () => $("li"))).toThrow("Duplicate transfer item key: 0");
    return $("div");
  });
  unmounts.push(mount(() => duplicate(), root));
});
