import { createComponent, createValue } from "@fimbul-works/seidr";
import { $button, $div, $form, $h2, $h3, $input, $label, $p, $section, $span } from "@fimbul-works/seidr/html";
import { createDialog, Dialog } from "@fimbul-works/seidr-ui";
import { CodeBlock } from "../app-components/code-block.js";

export const DialogShowcase = createComponent(() => {
  // Tier 2 coordinator demo
  const fgDialog = createDialog({
    id: "tier2-dialog-demo",
  });

  const usernameVal = createValue("SeidrWizard");
  const emailVal = createValue("wizard@fimbul.dev");

  return $section({ className: "card" }, [
    $div({ className: "card-header" }, [
      $h2({ className: "card-title" }, "Dialog"),
      $span({ className: "card-badge" }, "Widget"),
    ]),
    $p(
      { className: "card-desc" },
      "A modal or non-modal overlay window that overlays primary content. Features WAI-ARIA role='dialog', automatic focus trapping, outside pointer dismissal, escape key cancellation, document body scroll lock, screen reader isolation, and portaling.",
    ),

    $div({ className: "preview-box" }, [
      $div({ className: "dialog-showcase" }, [
        // Section 1: Tier 1 Standard Dialog
        $div({ className: "dialog-section-box" }, [
          $h3({ className: "dialog-heading" }, "Tier 1: All-in-One Dialog"),
          $p(
            { className: "dialog-desc" },
            "Convenience component rendering trigger, backdrop overlay, title, description, content body, and close button.",
          ),
          $div({ className: "dialog-row" }, [
            Dialog({
              id: "dialog-basic-demo",
              trigger: "Open Profile Dialog",
              title: "User Profile Overview",
              description: "Review and inspect your account configuration settings.",
              renderContent: () =>
                $div({ className: "dialog-body-stack" }, [
                  $p({ className: "dialog-body-text" }, "Account tier: Pro Developer"),
                  $p({ className: "dialog-body-text" }, "Active sessions: 2 devices connected"),
                ]),
            }),
          ]),
        ]),

        // Section 2: Interactive Form with Focus Trap & Body Scroll Lock
        $div({ className: "dialog-section-box" }, [
          $h3({ className: "dialog-heading" }, "Interactive Modal Form (Focus Trapped & Scroll Locked)"),
          $p(
            { className: "dialog-desc" },
            "Opening the modal locks background page scrolling, traps Tab key navigation inside the dialog, and restores focus to the trigger upon dismissal.",
          ),
          $div({ className: "dialog-row" }, [
            Dialog({
              id: "dialog-form-demo",
              trigger: "Edit Profile Settings ✏️",
              title: "Edit Profile",
              description: "Make changes to your user account information here.",
              renderContent: ({ closeDialog }) =>
                $form(
                  {
                    className: "dialog-form",
                    onsubmit: (e) => e.preventDefault(),
                  },
                  [
                    $div({ className: "dialog-field" }, [
                      $label({ htmlFor: "dlg-username", className: "dialog-label" }, "Username"),
                      $input({
                        id: "dlg-username",
                        className: "dialog-input",
                        value: usernameVal,
                        oninput: (e) => usernameVal((e.target as HTMLInputElement).value),
                      }),
                    ]),
                    $div({ className: "dialog-field" }, [
                      $label({ htmlFor: "dlg-email", className: "dialog-label" }, "Email Address"),
                      $input({
                        id: "dlg-email",
                        type: "email",
                        className: "dialog-input",
                        value: emailVal,
                        oninput: (e) => emailVal((e.target as HTMLInputElement).value),
                      }),
                    ]),
                    $button(
                      {
                        type: "button",
                        className: "dialog-submit-btn",
                        onclick: () => {
                          alert(`Saved: ${usernameVal()} (${emailVal()})`);
                          closeDialog();
                        },
                      },
                      "Save Changes",
                    ),
                  ],
                ),
            }),
          ]),
        ]),

        // Section 3: Tier 2 Fine-Grained Composition
        $div({ className: "dialog-section-box" }, [
          $h3({ className: "dialog-heading" }, "Tier 2: Fine-Grained Sculpted Composition (`createDialog`)"),
          $p(
            { className: "dialog-desc" },
            "Complete freedom over compound DOM elements, portals, and custom layout hierarchies.",
          ),
          $div({ className: "dialog-row" }, [
            fgDialog.Root({}, [
              fgDialog.Trigger({}, "Custom Sculpted Dialog 🛠️"),
              fgDialog.Portal({}, [
                fgDialog.Overlay({}),
                fgDialog.Content({ className: "dialog-sculpted-content" }, [
                  fgDialog.Title({}, "Sculpted Architecture"),
                  fgDialog.Description({}, "Composed using pre-bound compound element factories."),
                  $p(
                    { className: "dialog-body-text-spaced" },
                    "Each sub-element maintains full reactive state and strict accessibility semantics.",
                  ),
                  fgDialog.CloseButton({}, "Close"),
                ]),
              ]),
            ]),
          ]),
        ]),
      ]),
    ]),

    CodeBlock({
      code: `// Tier 1: All-in-One Dialog
Dialog({
  id: "profile-dialog",
  trigger: "Open Dialog",
  title: "Profile Overview",
  description: "Account configuration settings.",
  renderContent: ({ closeDialog }) => [
    $p("Dimensions, permissions, and session status..."),
    $button({ type: "button", onclick: closeDialog }, "Close"),
  ],
});

// Tier 2: Fine-Grained Composition
const dialog = createDialog();

dialog.Root({}, [
  dialog.Trigger({}, "Open Dialog"),
  dialog.Portal({}, [
    dialog.Overlay({}),
    dialog.Content({}, [
      dialog.Title({}, "Custom Title"),
      dialog.Description({}, "Custom Description"),
      dialog.CloseButton({}, "✕"),
    ]),
  ]),
]);`,
      language: "typescript",
    }),
  ]);
});
