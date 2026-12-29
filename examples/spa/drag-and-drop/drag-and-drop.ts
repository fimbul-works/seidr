import { $, createComponent, createValue, mount, onUnmounted } from "@fimbul-works/seidr";
import { containsPoint, createPointerDrag } from "@fimbul-works/seidr-dnd";
import { InventoryDemo } from "./inventory-demo.js";
import { SortableDemo } from "./sortable-demo.js";
import { TransferDemo } from "./transfer-demo.js";

const DragTile = createComponent(() => {
  const count = createValue(0);

  return $("div", { className: "drag-item" }, [
    $("div", { className: "drag-handle" }, "Drag me"),
    $("button", {
      type: "button",
      dataSize: "sm",
      textContent: count.as((value) => `Count ${value}`),
      onclick: () => count((value) => value + 1),
    }),
  ]);
}, "DragTile");

export const DragAndDrop = () => {
  const isOverZone = createValue<"start" | "zone" | null>(null);
  const isDropped = createValue(false);
  const drag = createPointerDrag();

  const tile = DragTile();
  const item = tile.nodes[0];
  if (!(item instanceof HTMLDivElement)) throw new Error("DragTile requires a single div root");

  const source = $(
    "section",
    { className: isOverZone.as((over) => (over === "start" ? "drag-area is-over" : "drag-area")), ariaLabel: "Area A" },
    [$("h2", "Area A"), tile],
  );
  const zone = $(
    "section",
    {
      className: isOverZone.as((over) => (over === "zone" ? "drag-area is-over" : "drag-area")),
      ariaLabel: "Area B",
    },
    $("h2", "Area B"),
  );

  const moveItem = (toZone: boolean) => {
    drag.cancel();
    (toZone ? zone : source).appendChild(item);
    isDropped(toZone);
  };

  item.onpointerdown = (event) => {
    if (!(event.target instanceof Element) || !event.target.closest(".drag-handle")) return;

    const destination = isDropped() ? "start" : "zone";
    const started = drag.start(event, item, {
      overlay: { source: item },
      target: (point) => (containsPoint(destination === "zone" ? zone : source, point) ? destination : null),
      move: (_delta, target) => isOverZone(target),
      end: () => {
        item.classList.remove("is-dragging");
        isOverZone(null);
      },
      onFinish: (result) => {
        if (result.status === "dropped") moveItem(result.target === "zone");
      },
    });
    if (started) item.classList.add("is-dragging");
  };
  onUnmounted(drag.cancel);

  return $("main", { className: "container drag-demo" }, [
    $("p", "Drag the tile between the two areas. Press Escape to cancel."),
    $("div", { className: "drag-board" }, [source, zone]),
    $(
      "button",
      {
        type: "button",
        onclick: () => moveItem(!isDropped()),
      },
      isDropped.as((dropped) => (dropped ? "Move tile to Area B" : "Move tile to Area A")),
    ),
    SortableDemo({}),
    SortableDemo({ horizontal: true }),
    TransferDemo(),
    InventoryDemo(),
  ]);
};

// In non-test environment, mount the component to the DOM.
if (!process.env.VITEST) {
  mount(DragAndDrop, document.body);
}
