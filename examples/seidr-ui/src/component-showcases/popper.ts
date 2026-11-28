import { createComponent, createRef, createValue } from "@fimbul-works/seidr";
import { $button, $div, $h2, $h3, $p, $section, $span } from "@fimbul-works/seidr/html";
import { createPopper, type Placement, Popper } from "@fimbul-works/seidr-ui";
import { CodeBlock } from "../components/code-block.js";
import "./popper.css";

export const PopperShowcase = createComponent(() => {
  const selectedPlacement = createValue<Placement>("bottom");
  const isVisible = createValue<boolean>(true);

  const anchorRef = createRef<HTMLButtonElement>();
  const tier1AnchorRef = createRef<HTMLButtonElement>();

  const popper = createPopper({
    anchorRef,
    placement: selectedPlacement,
    gutter: 8,
    flip: true,
    slide: true,
  });

  const placements: Placement[] = [
    "top",
    "top-start",
    "top-end",
    "bottom",
    "bottom-start",
    "bottom-end",
    "left",
    "right",
  ];

  return $section({ className: "card" }, [
    $div({ className: "card-header" }, [
      $h2({ className: "card-title" }, "Popper"),
      $span({ className: "card-badge" }, "Foundation"),
    ]),
    $p(
      { className: "card-desc" },
      "A floating element positioning engine powered by Floating UI. Handles 12 anchor placements, collision flipping, edge sliding, transform-origin calculation, and reactive SVG arrows for Select, Combobox, Popover, and Tooltip.",
    ),

    // Live Preview Box
    $div({ className: "preview-box" }, [
      $div({ className: "popper-showcase" }, [
        $div({ className: "popper-section-box" }, [
          $h3({ className: "popper-heading" }, "Interactive Placement Controls"),
          $div(
            { className: "popper-controls-row" },
            placements.map((p) =>
              $button(
                {
                  className: "popper-pill-btn",
                  dataActive: selectedPlacement.as((curr) => (curr === p ? "" : undefined)),
                  onclick: () => selectedPlacement(p),
                },
                p,
              ),
            ),
          ),
        ]),

        $div(
          {
            className: "popper-section-box",
            style: {
              minHeight: "260px",
              position: "relative",
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            },
          },
          [
            $button(
              {
                ref: anchorRef,
                className: "popper-anchor-button",
                onclick: () => {
                  isVisible(!isVisible());
                  void popper.updatePosition();
                },
              },
              "Anchor Element (Click to Toggle)",
            ),

            popper.Root(
              {
                style: {
                  position: "absolute",
                  inset: "0",
                  pointerEvents: "none",
                  display: isVisible.as((v) => (v ? "block" : "none")),
                },
              },
              [
                popper.Positioner({}, [
                  popper.Arrow(),
                  $div([
                    "Popper Positioned: ",
                    $span({ style: { fontWeight: "600", color: "hsl(217, 91%, 70%)" } }, [popper.currentPlacement]),
                  ]),
                ]),
              ],
            ),
          ],
        ),

        $div({ className: "popper-section-box" }, [
          $h3({ className: "popper-heading" }, "All-in-One Popper (Tier 1)"),
          $div(
            {
              style: {
                minHeight: "120px",
                position: "relative",
                width: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "flex-start",
                paddingLeft: "1rem",
              },
            },
            [
              $button({ ref: tier1AnchorRef, className: "popper-anchor-button" }, "Tier-1 Anchor"),
              Popper({
                anchorRef: tier1AnchorRef,
                placement: "right",
                gutter: 8,
                showArrow: true,
                style: { position: "absolute", inset: "0", pointerEvents: "none" },
                children: $div("Anchored with Tier-1 Popper"),
              }),
            ],
          ),
        ]),
      ]),
    ]),

    // Usage Examples
    CodeBlock({
      language: "typescript",
      code: `import { $div } from "@fimbul-works/seidr/html";
import { createPopper, Popper } from "@fimbul-works/seidr-ui";

// 1. All-in-One Component (Tier 1)
Popper({
  anchorRef: triggerRef,
  placement: "bottom-start",
  gutter: 8,
  showArrow: true,
  children: $div("Dropdown Content"),
});

// 2. Fine-Grained Coordinator (Tier 2)
const popper = createPopper({
  anchorRef: triggerRef,
  placement: "bottom",
  gutter: 6,
  flip: true,
  sameWidth: true,
});

popper.Root({}, [
  popper.Positioner({}, [
    popper.Arrow(),
    $div("Floating Content"),
  ]),
]);`,
    }),
  ]);
}, "PopperShowcase");
