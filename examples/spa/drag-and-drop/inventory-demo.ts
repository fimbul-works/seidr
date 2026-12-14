import { $, createComponent, createValue, onUnmounted } from "@fimbul-works/seidr";
import { containsPoint, createPointerDrag, type Point } from "@fimbul-works/seidr-dnd";

type Category = "faces" | "hands" | "flags";

interface InventoryItem {
  emoji: string;
  name: string;
  category: Category;
}

interface Slot {
  label: string;
  category?: Category;
  item: InventoryItem | null;
}

const initialSlots: Slot[] = [
  { label: "Faces", category: "faces", item: { emoji: "😎", name: "Smiling face with sunglasses", category: "faces" } },
  { label: "Hands", category: "hands", item: { emoji: "✌️", name: "Victory hand", category: "hands" } },
  { label: "Flags", category: "flags", item: { emoji: "🇫🇮", name: "Finland flag", category: "flags" } },
  { label: "Pack slot 1", item: { emoji: "😀", name: "Grinning face", category: "faces" } },
  { label: "Pack slot 2", item: { emoji: "👍", name: "Thumbs up", category: "hands" } },
  { label: "Pack slot 3", item: { emoji: "🇯🇵", name: "Japan flag", category: "flags" } },
  { label: "Pack slot 4", item: { emoji: "😉", name: "Winking face", category: "faces" } },
  { label: "Pack slot 5", item: { emoji: "👋", name: "Waving hand", category: "hands" } },
  { label: "Pack slot 6", item: { emoji: "🇧🇷", name: "Brazil flag", category: "flags" } },
  { label: "Pack slot 7", item: null },
  { label: "Pack slot 8", item: null },
  { label: "Pack slot 9", item: null },
];

const accepts = (slot: Slot, item: InventoryItem | null) =>
  item === null || slot.category === undefined || slot.category === item.category;

const canMove = (from: Slot, to: Slot) => from.item !== null && accepts(to, from.item) && accepts(from, to.item);

export const InventoryDemo = createComponent(() => {
  const slots = createValue(initialSlots);
  const selected = createValue<number | null>(null);
  const announcement = createValue("");
  const drag = createPointerDrag();
  let suppressClick = false;

  const moveItem = (from: number, to: number) => {
    const current = slots();
    const source = current[from];
    const destination = current[to];
    if (from === to || !source.item) return;

    if (!canMove(source, destination)) {
      announcement(`${source.item.name} cannot be moved to ${destination.label}.`);
      return;
    }

    const next = [...current];
    next[from] = { ...source, item: destination.item };
    next[to] = { ...destination, item: source.item };
    slots(next);
    selected(null);
    announcement(
      destination.item
        ? `Swapped ${source.item.name} and ${destination.item.name}.`
        : `Moved ${source.item.name} to ${destination.label}.`,
    );
  };

  const selectSlot = (index: number) => {
    const from = selected();
    if (from === index) {
      selected(null);
      announcement("Selection cleared.");
    } else if (from !== null) {
      moveItem(from, index);
    } else {
      const item = slots()[index].item;
      if (!item) return;
      selected(index);
      announcement(`Selected ${item.name}. Choose a destination slot.`);
    }
  };

  const hitTest = (point: Point) => buttons.findIndex((button) => containsPoint(button, point));
  const startDrag = (event: PointerEvent, index: number, button: HTMLButtonElement, icon: HTMLElement) => {
    suppressClick = false;
    const source = slots()[index];
    if (!source.item) return;

    let hovered = -1;
    const clearHover = () => buttons[hovered]?.classList.remove("inventory-over", "inventory-rejected");
    const started = drag.start(event, button, {
      overlay: { source: icon },
      target: (point) => {
        const to = hitTest(point);
        return to >= 0 && to !== index && canMove(slots()[index], slots()[to]) ? to : null;
      },
      move: ({ x, y }, target) => {
        const to = hitTest({ x: event.clientX + x, y: event.clientY + y });
        clearHover();
        hovered = to === index ? -1 : to;
        buttons[hovered]?.classList.add(target === null ? "inventory-rejected" : "inventory-over");
      },
      end: () => {
        clearHover();
        icon.classList.remove("inventory-origin");
      },
      onFinish: (result) => {
        const to = hitTest(result.point);
        suppressClick = result.status !== "missed" || to !== index || Math.hypot(result.delta.x, result.delta.y) > 4;
        if (!suppressClick) return;
        selected(null);
        if (result.status === "dropped") moveItem(index, result.target);
        else if (result.status === "missed" && to >= 0 && to !== index) {
          announcement(`${source.item?.name} cannot be moved to ${slots()[to].label}.`);
        } else if (result.status === "cancelled") {
          announcement("Drag cancelled.");
        }
      },
    });
    if (started) icon.classList.add("inventory-origin");
  };

  const buttons = initialSlots.map(({ label }, index) => {
    const item = slots.as((state) => state[index].item);
    const icon = $("span", {
      className: "inventory-emoji",
      ariaHidden: "true",
      textContent: item.as((value) => value?.emoji ?? ""),
    });
    const button = $(
      "button",
      {
        type: "button",
        className: "inventory-slot",
        ariaLabel: item.as((value) => `${label}: ${value?.name ?? "empty"}`),
        ariaPressed: selected.as((value) => value === index),
        onclick: (event) => {
          if (event.detail === 0 || !suppressClick) selectSlot(index);
        },
        onkeydown: (event) => {
          if (event.key === "Escape" && selected() !== null) {
            selected(null);
            announcement("Selection cleared.");
          }
        },
      },
      icon,
    );
    button.onpointerdown = (event) => startDrag(event, index, button, icon);
    return button;
  });

  onUnmounted(drag.cancel);

  return $("section", { className: "sort-demo inventory-demo", ariaLabel: "RPG inventory" }, [
    $("h2", "RPG inventory"),
    $("p", "Drag an item or select two slots to move or swap it. Equipment slots accept only their labeled category."),
    $("div", { className: "inventory-board" }, [
      $("div", { className: "inventory-panel" }, [
        $("h3", "Equipment"),
        $(
          "div",
          { className: "inventory-grid" },
          buttons
            .slice(0, 3)
            .map((button, index) =>
              $("div", { className: "inventory-equipment" }, [button, $("span", initialSlots[index].label)]),
            ),
        ),
      ]),
      $("div", { className: "inventory-panel" }, [
        $("h3", "Backpack"),
        $("div", { className: "inventory-grid" }, buttons.slice(3)),
      ]),
    ]),
    $("p", { className: "sr-only", role: "status", textContent: announcement }),
  ]);
}, "InventoryDemo");
