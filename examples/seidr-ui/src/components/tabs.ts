import { createComponent, createValue, mergeValues } from "@fimbul-works/seidr";
import { $div, $h2, $h3, $p, $section, $span } from "@fimbul-works/seidr/html";
import { Button, createTabs, Tabs, type TabsItemDescriptor } from "@fimbul-works/seidr-ui";
import { CodeBlock } from "../app-components/code-block.js";

export const TabsShowcase = createComponent(() => {
  // Fine-grained coordinator instance for example 2
  const customTabs = createTabs({ defaultValue: "preview" });

  // Dynamic reactive items state for example 5
  let nextPanelNumber = 4;
  const activeDynamicTab = createValue("panel-1");
  const dynamicItems = createValue<TabsItemDescriptor[]>([]);

  const removePanel = (key: string) => {
    dynamicItems((current) => current.filter((item) => item.value !== key));
  };

  const createPanelItem = (value: string, title: string, description: string): TabsItemDescriptor => ({
    value,
    trigger: title,
    content: $div({ className: "tabs-dynamic-panel" }, [
      $p(description),
      Button(
        {
          dataVariant: "destructive",
          onclick: () => removePanel(value),
        },
        "Remove This Panel",
      ),
    ]),
  });

  const initialPanels = (): TabsItemDescriptor[] => [
    createPanelItem("panel-1", "Overview", "Summary metrics and status indicators for the active workspace."),
    createPanelItem("panel-2", "Inspector", "Inspect live node properties, attributes, and reactive bindings."),
    createPanelItem("panel-3", "Console", "Diagnostic output, events, and runtime logs for active panels."),
  ];

  dynamicItems(initialPanels());

  const addPanel = () => {
    const num = nextPanelNumber++;
    const value = `panel-${num}`;
    dynamicItems((current) => [
      ...current,
      createPanelItem(value, `Panel ${num}`, `Dynamically added control panel #${num}.`),
    ]);
  };

  const removeActivePanel = () => {
    const key = activeDynamicTab();
    if (!key) return;
    removePanel(key);
  };

  const removeLastPanel = () => {
    dynamicItems((current) => current.slice(0, -1));
  };

  const resetPanels = () => {
    nextPanelNumber = 4;
    dynamicItems(initialPanels());
    activeDynamicTab("panel-1");
  };

  const isEmpty = dynamicItems.as((arr) => arr.length === 0);

  return $section({ className: "card" }, [
    $div({ className: "card-header" }, [
      $h2({ className: "card-title" }, "Tabs"),
      $span({ className: "card-badge" }, "Widget"),
    ]),
    $p(
      { className: "card-desc" },
      "A set of layered sections of content, known as tab panels, that are displayed one at a time. Supports automatic/manual keyboard roving focus, smooth active indicator sliding, and horizontal/vertical orientations.",
    ),

    // Live Preview
    $div({ className: "preview-box" }, [
      $div({ className: "tabs-showcase" }, [
        // 1. All-in-One Component (Tier 1) with Indicator
        $div({ className: "tabs-showcase-section" }, [
          $h3({ className: "tabs-showcase-heading" }, "1. All-in-One Tabs with Sliding Indicator"),
          Tabs({
            defaultValue: "account",
            indicator: true,
            items: [
              {
                value: "account",
                trigger: "Account",
                content: [$p("Manage your personal account profile, credentials, and notification settings.")],
              },
              {
                value: "billing",
                trigger: "Billing & Plans",
                content: [$p("View active subscriptions, invoices, payment methods, and current billing cycle.")],
              },
              {
                value: "team",
                trigger: "Team Members",
                content: [$p("Invite colleagues, configure role permissions, and audit organization activity.")],
              },
              {
                value: "security",
                trigger: "Security (Disabled)",
                disabled: true,
                content: [$p("Two-factor authentication and session management.")],
              },
            ],
          }),
        ]),

        // 2. Fine-Grained Coordinator (Tier 2) with Custom Markup
        $div({ className: "tabs-showcase-section" }, [
          $h3({ className: "tabs-showcase-heading" }, "2. Fine-Grained Coordinator (createTabs)"),
          customTabs.Root({}, [
            customTabs.List({}, [
              customTabs.Trigger({ value: "preview" }, [$span("👁️ "), $span("Preview")]),
              customTabs.Trigger({ value: "code" }, [$span("💻 "), $span("Code")]),
              customTabs.Trigger({ value: "changelog" }, [$span("📜 "), $span("Changelog")]),
              customTabs.Indicator({}),
            ]),
            customTabs.Content(
              { value: "preview" },
              $p("Live interactive preview rendered with pre-bound coordinator elements."),
            ),
            customTabs.Content(
              { value: "code" },
              $p("Generated Seidr TypeScript source code demonstrating zero-VDOM reactivity."),
            ),
            customTabs.Content(
              { value: "changelog" },
              $p("Recent component releases, bug fixes, and accessibility improvements."),
            ),
          ]),
        ]),

        // 3. Vertical Orientation
        $div({ className: "tabs-showcase-section" }, [
          $h3({ className: "tabs-showcase-heading" }, "3. Vertical Orientation"),
          Tabs({
            orientation: "vertical",
            defaultValue: "general",
            indicator: true,
            items: [
              {
                value: "general",
                trigger: "General",
                content: $p("General workspace configuration, language, and theme preferences."),
              },
              {
                value: "notifications",
                trigger: "Notifications",
                content: $p("Configure desktop alerts, push notifications, and email digests."),
              },
              {
                value: "integrations",
                trigger: "Integrations",
                content: $p("Connect GitHub, Slack, Linear, and other third-party developer webhooks."),
              },
            ],
          }),
        ]),

        // 4. Manual Activation Mode (Enter / Space to select)
        $div({ className: "tabs-showcase-section" }, [
          $h3(
            { className: "tabs-showcase-heading" },
            "4. Manual Activation (Navigate with arrows, press Space/Enter to activate)",
          ),
          Tabs({
            activationMode: "manual",
            defaultValue: "first",
            items: [
              {
                value: "first",
                trigger: "Overview",
                content: $p(
                  "Arrows only move focus between tabs; the active panel only changes when Space or Enter is pressed.",
                ),
              },
              {
                value: "second",
                trigger: "Metrics",
                content: $p("Real-time telemetry, response latencies, and uptime graphs."),
              },
              {
                value: "third",
                trigger: "Logs",
                content: $p("Structured JSON log streams captured during active component runs."),
              },
            ],
          }),
        ]),

        // 5. Dynamic Reactive Tab Items (Add / Remove Control Panels)
        $div({ className: "tabs-showcase-section" }, [
          $h3({ className: "tabs-showcase-heading" }, "5. Dynamic Reactive Tabs (Add / Remove Control Panels)"),
          $div({ className: "tabs-dynamic-toolbar" }, [
            Button({ dataVariant: "primary", onclick: addPanel }, "+ Add Panel"),
            Button({ disabled: isEmpty, onclick: removeActivePanel }, "Remove Active"),
            Button({ disabled: isEmpty, onclick: removeLastPanel }, "Remove Last"),
            Button({ onclick: resetPanels }, "Reset"),
            $span(
              { className: "tabs-dynamic-status" },
              mergeValues(() => `${dynamicItems().length} panels · active: ${activeDynamicTab() || "none"}`),
            ),
          ]),
          Tabs({
            defaultValue: "panel-1",
            indicator: true,
            onChange: (val) => activeDynamicTab(val),
            items: dynamicItems,
          }),
        ]),
      ]),
    ]),

    CodeBlock({
      language: "typescript",
      code: `import { createTabs, Tabs } from "@fimbul-works/seidr-ui";

// 1. All-in-One Component
Tabs({
  defaultValue: "account",
  indicator: true,
  items: [
    { value: "account", trigger: "Account", content: $p("Account settings...") },
    { value: "billing", trigger: "Billing", content: $p("Invoices...") },
    { value: "team", trigger: "Team", content: $p("Team members...") },
  ],
});

// 2. Fine-Grained Coordinator (createTabs)
const tabs = createTabs({ defaultValue: "preview" });

tabs.Root({}, [
  tabs.List({}, [
    tabs.Trigger({ value: "preview" }, "Preview"),
    tabs.Trigger({ value: "code" }, "Code"),
    tabs.Indicator({}),
  ]),
  tabs.Content({ value: "preview" }, $p("Preview panel...")),
  tabs.Content({ value: "code" }, $p("Code panel...")),
]);

// 3. Vertical Orientation
Tabs({
  orientation: "vertical",
  defaultValue: "general",
  indicator: true,
  items: [ ... ],
});

// 4. Dynamic Reactive Items (add / remove panels)
const items = createValue<TabsItemDescriptor[]>([
  { value: "panel-1", trigger: "Overview", content: $p("Overview panel...") },
]);

Tabs({
  defaultValue: "panel-1",
  indicator: true,
  items,
});

// Append a new panel dynamically
items((current) => [
  ...current,
  { value: "panel-2", trigger: "Panel 2", content: $p("New panel...") },
]);`,
    }),
  ]);
}, "TabsShowcase");
