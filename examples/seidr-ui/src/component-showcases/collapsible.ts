import { createComponent, createValue } from "@fimbul-works/seidr";
import { $div, $h2, $p, $section, $span } from "@fimbul-works/seidr/html";
import { Collapsible, createCollapsible } from "@fimbul-works/seidr-ui";
import { CodeBlock } from "../components/code-block.js";
import "./collapsible.css";

export const CollapsibleShowcase = createComponent(() => {
  const isControlledOpen = createValue(false);

  // Example 2 using pre-bound instance factory
  const colInstance = createCollapsible({ defaultOpen: true });

  return $section({ className: "card" }, [
    $div({ className: "card-header" }, [
      $h2({ className: "card-title" }, "Collapsible"),
      $span({ className: "card-badge" }, "Widget"),
    ]),
    $p(
      { className: "card-desc" },
      "An interactive disclosure widget that toggles the visibility of content, with full WAI-ARIA disclosure attributes and CSS transition support.",
    ),

    // Live Preview
    $div({ className: "preview-box" }, [
      $div({ className: "collapsible-showcase" }, [
        // 1. Unified Collapsible Component (uncontrolled)
        Collapsible({
          trigger: [$span("What is Seidr?"), $span({ className: "collapsible-chevron" }, "▼")],
          children: $p(
            "Seidr is a single-pass fine-grained reactive UI framework. Components execute exactly once to construct the DOM tree, and subsequent state mutations update targeted DOM nodes directly with zero VDOM overhead.",
          ),
        }),

        // 2. Pre-bound Instance Factory (createCollapsible) with defaultOpen: true
        colInstance.Root({}, [
          colInstance.Trigger({}, [
            $span("Pre-bound Instance Pattern (Collapsible.create)"),
            $span({ className: "collapsible-chevron" }, "▼"),
          ]),
          colInstance.Content(
            {},
            $p(
              "Using Collapsible.create() binds Root, Trigger, and Content into a coordinated compound instance with type-safe closures and zero ambient context races.",
            ),
          ),
        ]),

        // 3. Controlled Mode with CSS transitions via --seidr-collapsible-content-height
        Collapsible({
          open: isControlledOpen,
          onOpenChange: (open) => isControlledOpen(open),
          trigger: [
            isControlledOpen.as((o) => (o ? "Hide Advanced Settings" : "Show Advanced Settings")),
            $span({ className: "collapsible-chevron" }, "▼"),
          ],
          children: $p(
            "This panel stays mounted and animates height, padding, and opacity smoothly using --seidr-collapsible-content-height, @starting-style, and data-animating.",
          ),
        }),

        // 4. Disabled Collapsible
        Collapsible({
          disabled: true,
          trigger: [$span("🔒 Locked Disclosure (Disabled)"), $span({ className: "collapsible-chevron" }, "▼")],
          children: $p("Cannot be toggled when disabled."),
        }),
      ]),
    ]),

    CodeBlock({
      language: "typescript",
      code: `import { Collapsible } from "@fimbul-works/seidr-ui";

// 1. Unified All-In-One Helper
Collapsible({
  trigger: "What is Seidr?",
  children: $p("Seidr is a fine-grained reactive framework..."),
});

// 2. Pre-bound Instance Factory
const col = createCollapsible({ defaultOpen: true });

col.Root({}, [
  col.Trigger({}, "Toggle Section"),
  col.Content({}, $p("Collapsible details here...")),
]);

// 3. Controlled reactive state
Collapsible({
  open: isOpen,
  onOpenChange: (next) => isOpen(next),
  trigger: "Advanced Settings",
  children: $p("Animated content..."),
});`,
    }),
  ]);
}, "CollapsibleShowcase");
