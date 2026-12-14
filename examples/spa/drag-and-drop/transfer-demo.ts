import { $, createComponent, createValue, List, onUnmounted } from "@fimbul-works/seidr";
import {
  createListTransfer,
  createPointerDrag,
  createVerticalInsertion,
  createVerticalSort,
  moveArrayItem,
} from "@fimbul-works/seidr-dnd";

const columns = ["Left list", "Right list"] as const;
type Column = 0 | 1;
type Card = { id: string; label: string };

const TransferTile = createComponent<{
  card: Card;
  move: () => void;
  startDrag: (event: PointerEvent, tile: HTMLElement, handle: HTMLElement) => void;
}>(({ card, move, startDrag }) => {
  const count = createValue(0);
  const handle = $("span", { className: "sort-handle" }, "Drag");
  const tile = $("div", { className: "transfer-tile" }, [
    handle,
    $("span", { className: "sort-label", textContent: card.label }),
    $("button", {
      type: "button",
      className: "btn btn-small",
      ariaLabel: count.as((value) => `${card.label} count ${value}. Increment count`),
      textContent: count.as((value) => `Count ${value}`),
      onclick: () => count((value) => value + 1),
    }),
    $(
      "button",
      {
        type: "button",
        className: "btn btn-small",
        ariaLabel: `Move ${card.label} to the other list`,
        onclick: (event) => {
          move();
          if (event.currentTarget instanceof HTMLButtonElement) event.currentTarget.focus();
        },
      },
      "Move",
    ),
  ]);
  handle.onpointerdown = (event) => startDrag(event, tile, handle);
  return tile;
}, "TransferTile");

export const TransferDemo = createComponent(() => {
  const lists = [
    createValue<Card[]>([
      { id: "copper", label: "Copper" },
      { id: "silver", label: "Silver" },
    ]),
    createValue<Card[]>([{ id: "gold", label: "Gold" }]),
  ] as const;
  let nextItem = 1;
  const drag = createPointerDrag();
  const dropTarget = createValue<Column | null>(null);
  const announcement = createValue("");

  const getKey = (card: Card) => card.id;
  const getColumn = (id: string): Column => (lists[0]().some((card) => card.id === id) ? 0 : 1);

  const moveCard = (card: Card, index?: number) => {
    drag.cancel();
    const from = getColumn(card.id);
    const to = from === 0 ? 1 : 0;
    if (transfer.move(card.id, lists[from], lists[to], index)) {
      announcement(`${card.label} moved to the ${columns[to].toLowerCase()}.`);
    }
  };

  const startDrag = (card: Card, event: PointerEvent, tile: HTMLElement, handle: HTMLElement) => {
    const from = getColumn(card.id);
    const destination = from === 0 ? 1 : 0;
    const source = zones[from];
    const { zone, list } = zones[destination];
    const orders = [lists[0]().map(getKey), lists[1]().map(getKey)] as const;
    const rows = (container: HTMLElement) =>
      Array.from(container.children).filter((child): child is HTMLElement => child instanceof HTMLElement);
    const sort = createVerticalSort(source.list, rows(source.list), orders[from].indexOf(card.id), {
      overlay: true,
      dropZone: source.zone,
    });
    const insertion = createVerticalInsertion({
      zone,
      list,
      rows: rows(list),
      height: tile.getBoundingClientRect().height,
    });
    const started = drag.start<{ column: Column; index: number }>(event, handle, {
      overlay: { source: tile },
      target: (point) => {
        const sortIndex = sort.target(point);
        if (sortIndex !== null) return { column: from, index: sortIndex };
        const insertIndex = insertion.target(point);
        return insertIndex === null ? null : { column: destination, index: insertIndex };
      },
      move: ({ y }, target) => {
        sort.preview(y, target?.column === from ? target.index : null);
        insertion.preview(target?.column === destination ? target.index : null);
        dropTarget(target?.column ?? null);
      },
      end: () => {
        source.list.classList.remove("is-projecting");
        list.classList.remove("is-projecting");
        sort.clear();
        insertion.clear();
        tile.classList.remove("is-dragging");
        dropTarget(null);
      },
      onFinish: (result) => {
        if (result.status !== "dropped" || getColumn(card.id) !== from) return;
        const { column, index } = result.target;
        const target = lists[column]();
        const anchor = orders[column][index];
        const position = anchor === undefined ? target.length : target.findIndex((entry) => entry.id === anchor);

        if (column === from) {
          const oldPosition = target.findIndex((entry) => entry.id === card.id);
          const reordered = moveArrayItem(target, oldPosition, position);
          if (reordered === target) return;
          lists[column](reordered);
          announcement(
            `${card.label} moved to position ${position + 1} of ${reordered.length} in the ${columns[column].toLowerCase()}.`,
          );
        } else {
          moveCard(card, position);
        }
      },
    });
    if (started) {
      source.list.classList.add("is-projecting");
      list.classList.add("is-projecting");
      tile.classList.add("is-dragging");
    }
  };

  const transfer = createListTransfer(getKey, (card) =>
    TransferTile({
      card,
      move: () => moveCard(card),
      startDrag: (event, tile, handle) => startDrag(card, event, tile, handle),
    }),
  );

  const renderList = (column: Column) => {
    const slots = List(lists[column], getKey, (value) => transfer.slot(value, (child) => $("li", child)));

    const list = $("ul", { className: "transfer-list" }, slots);
    const zone = $(
      "section",
      {
        ariaLabel: columns[column],
        className: dropTarget.as((target) => (target === column ? "transfer-zone is-over" : "transfer-zone")),
      },
      [
        $("h3", columns[column]),
        list,
        $("div", { className: "transfer-controls" }, [
          $(
            "button",
            {
              type: "button",
              className: "btn btn-small",
              ariaLabel: `Add item to ${columns[column].toLowerCase()}`,
              onclick: () => {
                drag.cancel();
                const number = nextItem++;
                lists[column]((items) => [...items, { id: `card-${number}`, label: `Card ${number}` }]);
              },
            },
            "Add item",
          ),
          $(
            "button",
            {
              type: "button",
              className: "btn btn-small",
              ariaLabel: `Remove last item from ${columns[column].toLowerCase()}`,
              disabled: lists[column].as((items) => items.length === 0),
              onclick: () => {
                drag.cancel();
                lists[column]((items) => items.slice(0, -1));
              },
            },
            "Remove last",
          ),
        ]),
      ],
    );
    return { zone, list };
  };

  const zones = [renderList(0), renderList(1)] as const;
  const board = $(
    "div",
    { className: "drag-board transfer-board" },
    zones.map(({ zone }) => zone),
  );

  onUnmounted(drag.cancel);

  return $("section", { className: "sort-demo", ariaLabel: "Move between lists" }, [
    $("h2", "Move between lists"),
    $("p", "Drag a tile to reorder its list or move it to the other list. The Move button sends it to the other list."),
    board,
    $("p", { className: "sr-only", role: "status", textContent: announcement }),
  ]);
}, "TransferDemo");
