import { $, createValue, mount, Show, Transition, TransitionList } from "@fimbul-works/seidr";

function compareBranches() {
  const open = createValue(true);

  function panel(name: string, render: typeof Transition) {
    let instance = 0;
    return $("div", { className: "branch" }, [
      $("h3", name),
      $("div", { className: "slot" }, [
        $("span", { className: "empty" }, "Unmounted"),
        render(open, () =>
          $("label", { className: "panel" }, [
            $("span", { className: "instance" }, `Instance ${++instance}`),
            $("input", { ariaLabel: `${name} draft`, value: "Edit this text" }),
          ]),
        ),
      ]),
    ]);
  }

  return $("section", { className: "card" }, [
    $("div", { className: "toolbar" }, [
      $("h2", "Reopen a panel"),
      $("button", {
        type: "button",
        dataVariant: "primary",
        ariaControls: "panels",
        ariaExpanded: open.as((v) => (v ? "true" : "false")),
        textContent: open.as((v) => (v ? "Close both" : "Open both")),
        onclick: () => open((v) => !v),
      }),
    ]),
    $(
      "p",
      "Edit both fields, close the panels and reopen them mid-exit. Only Transition keeps your draft. Wait for the exit to finish and both start fresh.",
    ),
    $("div", { id: "panels" }, [panel("Show", Show), panel("Transition", Transition)]),
  ]);
}

function keyedRows() {
  const rows = createValue([1, 2, 3]);
  const removed = createValue<{ id: number; index: number }[]>([]);
  let nextId = 4;
  const undo = $(
    "button",
    {
      type: "button",
      disabled: removed.as((stack) => !stack.length),
      onclick: () => {
        const last = removed().at(-1);
        if (!last) return;
        rows((current) => current.toSpliced(last.index, 0, last.id));
        undo.ownerDocument.getElementById(`draft-${last.id}`)?.focus();
        removed((stack) => stack.slice(0, -1));
      },
    },
    "Undo",
  );

  return $("section", { className: "card" }, [
    $("div", { className: "toolbar" }, [
      $("h2", "TransitionList"),
      $("div", { className: "actions" }, [
        $("button", { type: "button", onclick: () => rows((current) => [...current, nextId++]) }, "Add"),
        $(
          "button",
          {
            type: "button",
            disabled: rows.as((current) => current.length < 2),
            onclick: () => rows((current) => current.toReversed()),
          },
          "Reverse",
        ),
        undo,
      ]),
    ]),
    $(
      "p",
      "Remove a row to watch it slide out, then close the gap. Undo during either phase to keep your edits. Undo later to create a fresh input.",
    ),
    $("ul", { className: "rows", ariaLabel: "Keyed rows" }, [
      TransitionList(
        rows,
        (id) => id,
        (item) => {
          const id = item();
          const body = $("div", { className: "row-body" }, [
            $("span", { className: "instance" }, `Key ${id}`),
            $("input", { id: `draft-${id}`, ariaLabel: `Draft for key ${id}`, value: `Draft ${id}` }),
            $(
              "button",
              {
                type: "button",
                ariaLabel: `Remove key ${id}`,
                onclick: () => {
                  const index = rows().indexOf(id);
                  removed((stack) => [...stack, { id, index }]);
                  undo.focus({ preventScroll: true });
                  rows((current) => current.toSpliced(index, 1));
                },
              },
              "Remove",
            ),
          ]);
          return $("li", { className: "row" }, body);
        },
      ),
    ]),
    $("span", {
      role: "status",
      className: "count",
      textContent: rows.as((current) => `${current.length} active ${current.length === 1 ? "row" : "rows"}`),
    }),
  ]);
}

export function Transitions() {
  const duration = createValue(1200);
  const speed = $("input", {
    id: "duration",
    type: "range",
    min: "100",
    max: "3000",
    step: "100",
    value: String(duration()),
    oninput: () => duration(speed.valueAsNumber),
  });

  return $("div", { className: "transitions", style: { "--exit-time": duration.as((ms) => `${ms}ms`) } }, [
    $("div", { className: "speed" }, [
      $("label", { htmlFor: "duration" }, "Exit duration"),
      speed,
      $(
        "output",
        duration.as((ms) => `${ms} ms`),
      ),
    ]),
    $("p", { className: "reduced" }, "Reduced motion is enabled. Panels and rows close immediately."),
    compareBranches(),
    keyedRows(),
  ]);
}

if (!process.env.VITEST) mount(Transitions, document.getElementById("app")!);
