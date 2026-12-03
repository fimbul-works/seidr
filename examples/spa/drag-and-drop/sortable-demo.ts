import { $, createComponent, createValue, List, onUnmounted } from "@fimbul-works/seidr";
import { createHorizontalSort, createPointerDrag, createVerticalSort, moveArrayItem } from "@fimbul-works/seidr-dnd";

const initialItems = [
  { id: "amber", label: "Amber" },
  { id: "jade", label: "Jade" },
  { id: "violet", label: "Violet" },
];

export const SortableDemo = createComponent<{ horizontal?: boolean }>(({ horizontal = false }) => {
  const [backward, forward] = horizontal ? ["Left", "Right"] : ["Up", "Down"];
  const axis = horizontal ? "x" : "y";
  const createSort = horizontal ? createHorizontalSort : createVerticalSort;
  const title = horizontal ? "Reorder horizontally" : "Reorder a list";
  const items = createValue(initialItems);
  let nextItem = 1;
  const announcement = createValue("");
  const drag = createPointerDrag();

  const moveRow = (from: number, to: number) => {
    const current = items();
    const next = moveArrayItem(current, from, to);
    if (next === current) return;

    items(next);
    announcement(`${next[to].label} moved to position ${to + 1} of ${next.length}.`);
  };

  const rows = List(
    items,
    (item) => item.id,
    (item) => {
      const { id, label } = item();
      const count = createValue(0);
      const index = items.as((order) => order.findIndex((entry) => entry.id === id));
      const handle = $("span", { className: "sort-handle" }, "Drag");

      const backwardButton = $(
        "button",
        {
          type: "button",
          className: "btn btn-small",
          ariaLabel: `Move ${label} ${backward.toLowerCase()}`,
          disabled: index.as((position) => position === 0),
          onclick: () => moveWithButton(-1),
        },
        backward,
      );

      const forwardButton = $(
        "button",
        {
          type: "button",
          className: "btn btn-small",
          ariaLabel: `Move ${label} ${forward.toLowerCase()}`,
          disabled: items.as((order) => order.at(-1)?.id === id),
          onclick: () => moveWithButton(1),
        },
        forward,
      );

      const row = $("li", { className: "sort-row" }, [
        handle,
        $("span", { className: "sort-label", textContent: label }),
        $("div", { className: "buttons" }, [
          $("button", {
            type: "button",
            className: "btn btn-small",
            ariaLabel: count.as((value) => `${label} count ${value}. Increment count`),
            textContent: count.as((value) => `Count ${value}`),
            onclick: () => count((value) => value + 1),
          }),
          backwardButton,
          forwardButton,
        ]),
      ]);

      const moveWithButton = (offset: number) => {
        drag.cancel();
        const from = index();
        moveRow(from, from + offset);
        // A reorder can detach the focused button briefly or disable it at the boundary.
        const [preferred, alternate] =
          offset === -1 ? [backwardButton, forwardButton] : [forwardButton, backwardButton];
        (preferred.disabled ? alternate : preferred).focus();
      };

      handle.onpointerdown = (event) => {
        const from = index();
        const orderedRows = Array.from(list.querySelectorAll<HTMLElement>(".sort-row"));
        const order = items().map((entry) => entry.id);
        const sort = createSort(list, orderedRows, from, { overlay: true });
        const started = drag.start(event, handle, {
          overlay: { source: row },
          target: sort.target,
          move: (delta, target) => sort.preview(delta[axis], target),
          end: () => {
            list.classList.remove("is-projecting");
            sort.clear();
            row.classList.remove("is-dragging");
          },
          onFinish: (result) => {
            if (result.status !== "dropped") return;
            const current = items();
            const sourceIndex = current.findIndex((entry) => entry.id === id);
            const targetIndex = current.findIndex((entry) => entry.id === order[result.target]);
            moveRow(sourceIndex, targetIndex);
          },
        });
        if (started) {
          list.classList.add("is-projecting");
          row.classList.add("is-dragging");
        }
      };

      return row;
    },
  );

  const list = $(
    "ol",
    { className: horizontal ? "sort-list sort-list-horizontal" : "sort-list", ariaLabel: "Sortable tiles" },
    rows,
  );
  onUnmounted(drag.cancel);

  return $("section", { className: "sort-demo", ariaLabel: title }, [
    $("h2", title),
    $("p", `Drag a tile by its handle, or use ${backward} and ${forward}. Each counter stays with its tile.`),
    list,
    $(
      "button",
      {
        type: "button",
        className: "btn",
        onclick: () => {
          drag.cancel();
          const number = nextItem++;
          items((order) => [...order, { id: `item-${number}`, label: `Item ${number}` }]);
        },
      },
      "Add item",
    ),
    $("p", { className: "sr-only", role: "status", textContent: announcement }),
  ]);
}, "SortableDemo");
