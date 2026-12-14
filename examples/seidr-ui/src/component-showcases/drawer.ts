import { createComponent, createValue } from "@fimbul-works/seidr";
import {
  $button,
  $code,
  $div,
  $h2,
  $h3,
  $input,
  $label,
  $li,
  $p,
  $section,
  $span,
  $strong,
  $ul,
} from "@fimbul-works/seidr/html";
import { createDrawer, Drawer, type DrawerDirection } from "@fimbul-works/seidr-ui";
import { CodeBlock } from "../components/code-block.js";
import "./drawer.css";

const DIRECTIONS: DrawerDirection[] = ["bottom", "top", "left", "right"];

export const DrawerShowcase = createComponent(() => {
  const direction = createValue<DrawerDirection>("bottom");
  const closeOnEscape = createValue(true);
  const draftText = createValue("Type here — 1st Escape clears via preventDefault()");
  const escapeStatus = createValue(
    "Press Escape while the Drawer is open to test dismissal or input preventDefault().",
  );
  const swipeLog = createValue(
    "Drag on the Overlay backdrop toward the Drawer's origin edge to dismiss or bounce back.",
  );

  const renderEscapeToggle = () =>
    $button(
      {
        type: "button",
        className: closeOnEscape.as((v) => `control-btn ${v ? "active" : ""}`),
        onclick: () => closeOnEscape(!closeOnEscape()),
      },
      closeOnEscape.as((v) => (v ? "Escape to Dismiss: ON" : "Escape to Dismiss: OFF")),
    );

  const renderDirectionPicker = () =>
    $div({ className: "drawer-row" }, [
      DIRECTIONS.map((dir) =>
        $button(
          {
            type: "button",
            className: direction.as((cur) => `control-btn ${cur === dir ? "active" : ""}`),
            onclick: () => direction(dir),
          },
          dir.charAt(0).toUpperCase() + dir.slice(1),
        ),
      ),
    ]);

  // Tier 2 fine-grained coordinator demo
  const tier2Drawer = createDrawer({
    id: "tier2-drawer-demo",
    direction,
    closeOnEscapeKeyDown: closeOnEscape,
    onSwipeEnd: (detail) => {
      swipeLog(
        `onSwipeEnd → direction="${detail.direction}" | dismissed=${detail.dismissed} | offset=${Math.round(detail.offset)}px | velocity=${detail.velocity.toFixed(2)}px/ms`,
      );
    },
  });

  return $section({ className: "card" }, [
    $div({ className: "card-header" }, [
      $h2({ className: "card-title" }, "Drawer"),
      $span({ className: "card-badge" }, "Widget"),
    ]),
    $p(
      { className: "card-desc" },
      "An edge-docked modal or non-modal overlay panel anchored to top, right, bottom, or left. Shares Dialog's focus trap, scroll lock, and Escape/outside-click dismissal, plus Overlay drag-to-dismiss with cancelable bounce-back.",
    ),

    $div({ className: "preview-box" }, [
      $div({ className: "drawer-showcase" }, [
        // 1. Reactive Direction + Tier 1 Drawer
        $div({ className: "drawer-section-box" }, [
          $h3({ className: "drawer-heading" }, "1. Reactive Edge Direction & Escape Guard (Tier 1)"),
          $p(
            { className: "drawer-desc" },
            "Pick an edge below (or switch edges while the Drawer is open). Drag on the dark Overlay backdrop to swipe it away toward its origin edge, or release early to bounce back.",
          ),
          $div({ className: "drawer-row" }, [renderDirectionPicker(), renderEscapeToggle()]),
          $div({ className: "drawer-row" }, [
            Drawer({
              id: "showcase-tier1-drawer",
              direction,
              closeOnEscapeKeyDown: closeOnEscape,
              trigger: direction.as((d) => `Open ${d.toUpperCase()} Drawer`),
              title: direction.as((d) => `Drawer (${d})`),
              description: "Switch direction live or test guarded Escape key handling below.",
              onSwipeEnd: (detail) => {
                swipeLog(
                  `onSwipeEnd → direction="${detail.direction}" | dismissed=${detail.dismissed} | offset=${Math.round(detail.offset)}px | velocity=${detail.velocity.toFixed(2)}px/ms`,
                );
              },
              renderContent: ({ closeDrawer }) =>
                $div({ style: "display: flex; flex-direction: column; gap: 0.9rem;" }, [
                  $div({ style: "display: flex; flex-direction: column; gap: 0.4rem;" }, [
                    $span({ style: "font-size: 0.8rem; color: #94a3b8;" }, "Switch edge dynamically while open:"),
                    renderDirectionPicker(),
                  ]),
                  $div({ style: "display: flex; flex-direction: column; gap: 0.4rem;" }, [
                    $span({ style: "font-size: 0.8rem; color: #94a3b8;" }, "Escape dismissal setting:"),
                    renderEscapeToggle(),
                  ]),
                  $div({ style: "display: flex; flex-direction: column; gap: 0.4rem;" }, [
                    $label(
                      { htmlFor: "drawer-esc-guard", style: "font-size: 0.8rem; color: #94a3b8;" },
                      "Guarded input (Escape clears non-empty text via preventDefault(); 2nd Escape closes):",
                    ),
                    $input({
                      id: "drawer-esc-guard",
                      value: draftText,
                      placeholder: "Empty — pressing Escape now bubbles to close the Drawer...",
                      style:
                        "background: #18181b; border: 1px solid #3f3f4e; border-radius: 6px; padding: 0.5rem; color: #f4f4f5;",
                      oninput: (e: Event) => draftText((e.target as HTMLInputElement).value),
                      onkeydown: (e: KeyboardEvent) => {
                        if (e.key === "Escape" && draftText().length > 0) {
                          e.preventDefault();
                          draftText("");
                          escapeStatus(
                            "Input handled Escape via preventDefault() and cleared text — Drawer stayed open.",
                          );
                        }
                      },
                    }),
                    $span({ style: "font-size: 0.78rem; color: #94a3b8;" }, escapeStatus),
                  ]),
                  $div({ className: "drawer-row" }, [
                    $button(
                      {
                        type: "button",
                        className: "control-btn",
                        onclick: closeDrawer,
                      },
                      "Close via closeDrawer()",
                    ),
                  ]),
                ]),
              footer: $button(
                {
                  type: "button",
                  className: "control-btn",
                  onclick: () => direction("bottom"),
                },
                "Reset Direction to Bottom",
              ),
            }),
          ]),
          $div({ className: "drawer-swipe-log" }, swipeLog),
        ]),

        // 2. Tier 2 Fine-Grained Coordinator
        $div({ className: "drawer-section-box" }, [
          $h3({ className: "drawer-heading" }, "2. Tier 2 Coordinator Composition (createDrawer)"),
          $p(
            { className: "drawer-desc" },
            "Compose Root, Trigger, Portal, Overlay, Content, Handle, Header, Title, Description, Footer, and CloseButton explicitly while sharing the reactive direction state.",
          ),
          $div({ className: "drawer-row" }, [
            tier2Drawer.Root({}, [
              tier2Drawer.Trigger({}, "Open Tier 2 Drawer"),
              tier2Drawer.Portal({}, [
                tier2Drawer.Overlay(),
                tier2Drawer.Content({}, [
                  tier2Drawer.Handle(),
                  tier2Drawer.CloseButton({}, "✕"),
                  tier2Drawer.Header({}, [
                    tier2Drawer.Title({}, "Fine-Grained Drawer"),
                    tier2Drawer.Description({}, "Drag the Overlay backdrop to swipe away or release early to cancel."),
                  ]),
                  $p(
                    { className: "drawer-desc" },
                    tier2Drawer.direction.as((d) => `Currently anchored to the "${d}" edge.`),
                  ),
                  tier2Drawer.Footer({}, [tier2Drawer.CloseButton({ className: "control-btn" }, "Close Drawer")]),
                ]),
              ]),
            ]),
          ]),
        ]),
      ]),
    ]),

    $div({ className: "drawer-section-box" }, [
      $h3({ className: "drawer-heading" }, "How Drawer Works"),
      $ul({ style: "display: flex; flex-direction: column; gap: 0.5rem; padding-left: 1.25rem; margin: 0;" }, [
        $li({}, [
          $strong({}, "Shared Dialog Foundation: "),
          "Composes ",
          $code({}, "useDialog"),
          ", ",
          $code({}, "DialogOverlay"),
          ", and ",
          $code({}, "DialogContent"),
          " for focus trapping, scroll locking, screen-reader isolation, and ",
          $code({}, "Escape"),
          " dismissal (which automatically skips closing if an earlier listener calls ",
          $code({}, "preventDefault()"),
          ").",
        ]),
        $li({}, [
          $strong({}, "Overlay-Only Swipe Dismissal & Exit Transitions: "),
          "Dragging on ",
          $code({}, "Overlay"),
          " toward the Drawer's origin edge sets ",
          $code({}, "--drawer-swipe-x"),
          ", ",
          $code({}, "--drawer-swipe-y"),
          ", ",
          $code({}, "--drawer-swipe-progress"),
          ", and ",
          $code({}, "data-swiping"),
          ". Releasing below ",
          $code({}, "swipeThreshold"),
          " bounces back without unmounting, while dismissing preserves the release offset and awaits CSS exit animations via ",
          $code({}, "onBeforeUnmount"),
          " + ",
          $code({}, "waitForAnimations"),
          " (",
          $code({}, "data-exiting"),
          ").",
        ]),
      ]),
    ]),

    CodeBlock({
      language: "typescript",
      code: `import { createValue } from "@fimbul-works/seidr";
import { Drawer, type DrawerDirection } from "@fimbul-works/seidr-ui";

const direction = createValue<DrawerDirection>("right");

Drawer({
  direction,
  trigger: "Open Drawer",
  title: "Preferences",
  description: "Swipe on the overlay toward the right edge or press Escape to close.",
  renderContent: ({ closeDrawer }) =>
    $button({ type: "button", onclick: closeDrawer }, "Save & Close"),
});`,
    }),
  ]);
}, "DrawerShowcase");
