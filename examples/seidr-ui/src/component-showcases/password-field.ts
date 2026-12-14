import { createComponent, createValue, mergeValues, Show } from "@fimbul-works/seidr";
import {
  $button,
  $code,
  $div,
  $form,
  $h2,
  $h3,
  $li,
  $p,
  $section,
  $span,
  $strong,
  $ul,
} from "@fimbul-works/seidr/html";
import { createPasswordField, PasswordField, type ValidationState } from "@fimbul-works/seidr-ui";
import { CodeBlock } from "../components/code-block.js";
import "./password-field.css";

interface PasswordStrength {
  level: "empty" | "weak" | "fair" | "strong";
  message: string;
  validationState: ValidationState | undefined;
}

function evaluatePassword(password: string): PasswordStrength {
  if (!password) {
    return { level: "empty", message: "Enter a password to evaluate strength.", validationState: undefined };
  }

  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score += 1;

  if (password.length < 8 || score <= 1) {
    return {
      level: "weak",
      message: "Weak password — use at least 8 characters with mixed case, numbers, and symbols.",
      validationState: "invalid",
    };
  }
  if (score <= 3) {
    return {
      level: "fair",
      message: "Fair password — adding length or a symbol will make it stronger.",
      validationState: "valid",
    };
  }
  return {
    level: "strong",
    message: "Strong password!",
    validationState: "valid",
  };
}

export const PasswordFieldShowcase = createComponent(() => {
  const isFieldDisabled = createValue(false);
  const isFieldReadOnly = createValue(false);

  // Demo 1: Tier 1 PasswordField with live weak-password feedback via onInput
  const livePassword = createValue("");
  const strength = createValue<PasswordStrength>(evaluatePassword(""));

  // Demo 2: Tier 1 Custom Indicator & Toggle Visibility Tracking
  const isPinVisible = createValue(false);

  // Demo 3: Tier 2 Coordinator inside a native <form> (auto-masks on submit & readOnly)
  const formSubmittedMessage = createValue<string | null>(null);
  const loginPassword = createPasswordField({
    id: "showcase-login-password",
    name: "password",
    defaultValue: "s3cr3t-pass",
    required: true,
    disabled: isFieldDisabled,
    readOnly: isFieldReadOnly,
  });

  const handleFormSubmit = (e: Event) => {
    e.preventDefault();
    formSubmittedMessage(
      `Submitted ${loginPassword.getValue().length} chars — input automatically reverted to type="${loginPassword.inputType()}".`,
    );
  };

  return $section({ className: "card" }, [
    $div({ className: "card-header" }, [
      $h2({ className: "card-title" }, "PasswordField"),
      $span({ className: "card-badge" }, "Form"),
    ]),
    $p(
      { className: "card-desc" },
      "A FormControl-backed password input that toggles cleanly between masked (type='password') and clear-text (type='text') modes, exposes live onInput/onChange hooks for weak-password warnings, and automatically re-masks on read-only transitions or form submission.",
    ),

    $div({ className: "preview-box" }, [
      $div({ className: "controls-row" }, [
        $button(
          {
            type: "button",
            className: isFieldDisabled.as((d) => `control-btn ${d ? "active" : ""}`),
            onclick: () => isFieldDisabled(!isFieldDisabled()),
          },
          isFieldDisabled.as((d) => (d ? "Enable Fields" : "Disable Fields")),
        ),
        $button(
          {
            type: "button",
            className: isFieldReadOnly.as((ro) => `control-btn ${ro ? "active" : ""}`),
            onclick: () => isFieldReadOnly(!isFieldReadOnly()),
          },
          isFieldReadOnly.as((ro) => (ro ? "Set Editable" : "Set Read-Only (Re-masks)")),
        ),
      ]),

      $div({ className: "password-field-showcase" }, [
        // 1. Tier 1 with Live Weak-Password Warning via onInput
        $div({ className: "password-field-box" }, [
          $span(
            { className: "password-field-box-title" },
            "1. Tier 1 Live Weak-Password Warning (onInput + validationState)",
          ),
          PasswordField({
            id: "showcase-pw-strength",
            name: "new-password",
            label: "Create Password",
            placeholder: "Type a password...",
            autoComplete: "new-password",
            value: livePassword,
            onInput: (val) => {
              strength(evaluatePassword(val));
            },
            validationState: strength.as((s) => s.validationState),
            required: true,
            disabled: isFieldDisabled,
            readOnly: isFieldReadOnly,
            description: "Toggle visibility with the button; try toggling Read-Only while revealed.",
            errorMessage: strength.as((s) => s.message),
          }),
          $div({ className: "password-strength-row" }, [
            $div({ className: "password-strength-track" }, [
              $div({
                className: "password-strength-fill",
                dataLevel: strength.as((s) => s.level),
              }),
            ]),
            $span(
              {
                className: "password-strength-label",
                dataLevel: strength.as((s) => s.level),
              },
              strength.as((s) => s.message),
            ),
          ]),
        ]),

        // 2. Tier 1 with Custom Indicator Content & Hidden Toggle Option
        $div({ className: "password-field-box" }, [
          $span({ className: "password-field-box-title" }, "2. Custom Indicator Labels & Controlled Visibility"),
          PasswordField({
            id: "showcase-pw-custom-indicator",
            label: "API Secret",
            defaultValue: "sk_live_9942_example",
            visible: isPinVisible,
            onVisibilityChange: (v) => isPinVisible(v),
            visibleContent: "🙈 Hide Secret",
            hiddenContent: "👁 Reveal Secret",
            disabled: isFieldDisabled,
            readOnly: isFieldReadOnly,
          }),
          $div(
            { className: "password-field-value-display" },
            isPinVisible.as((v) => `Current mode: ${v ? 'clear-text (type="text")' : 'masked (type="password")'}`),
          ),
          PasswordField({
            id: "showcase-pw-no-toggle",
            label: "Hardware PIN (showToggle: false)",
            placeholder: "Always masked",
            showToggle: false,
            disabled: isFieldDisabled,
            readOnly: isFieldReadOnly,
          }),
        ]),

        // 3. Tier 2 Coordinator inside Form (Submit Re-Masks + Reset)
        $div({ className: "password-field-box" }, [
          $span({ className: "password-field-box-title" }, "3. Tier 2 Coordinator in <form> (Submit Re-masks & Reset)"),
          $form(
            {
              className: "password-field-demo-form",
              onsubmit: handleFormSubmit,
              onreset: () => formSubmittedMessage(null),
            },
            [
              loginPassword.Root({}, [
                loginPassword.Label({}, "Account Password"),
                loginPassword.Control({}, [
                  loginPassword.Input({ placeholder: "Enter password..." }),
                  loginPassword.Trigger({}, [
                    loginPassword.Indicator({
                      visibleContent: "Mask",
                      hiddenContent: "Reveal",
                    }),
                  ]),
                ]),
                loginPassword.Description(
                  {},
                  "Reveal the password and click Submit Form — it automatically reverts back to type='password'.",
                ),
              ]),
              $div({ className: "controls-row" }, [
                $button(
                  {
                    type: "submit",
                    className: "control-btn active",
                    disabled: isFieldDisabled,
                  },
                  "Submit Form",
                ),
                $button(
                  {
                    type: "reset",
                    className: "control-btn",
                    disabled: isFieldDisabled,
                  },
                  "Reset Form",
                ),
              ]),
            ],
          ),
          $div(
            { className: "password-field-value-display" },
            mergeValues(() => `inputType: "${loginPassword.inputType()}" | length: ${loginPassword.value().length}`, {
              parents: [loginPassword.inputType, loginPassword.value],
            }),
          ),
          Show(
            formSubmittedMessage.as((m) => !!m),
            () =>
              $div(
                { className: "password-field-submit-result" },
                formSubmittedMessage.as((m) => m ?? ""),
              ),
          ),
        ]),
      ]),
    ]),

    $div({ className: "password-field-docs" }, [
      $h3({ className: "password-field-docs-title" }, "How PasswordField Works"),
      $ul({ className: "password-field-docs-list" }, [
        $li({}, [
          $strong({}, "FormControl Core: "),
          "Shares ",
          $code({}, "useFormControl"),
          " wiring for ",
          $code({}, "Label"),
          ", ",
          $code({}, "Description"),
          ", conditional ",
          $code({}, "ErrorMessage"),
          ", and ",
          $code({}, "data-valid / data-invalid / data-required / data-disabled / data-readonly"),
          " attributes.",
        ]),
        $li({}, [
          $strong({}, "In-Place Clear-Text Toggle: "),
          "Reactively updates ",
          $code({}, "type"),
          " between ",
          $code({}, '"password"'),
          " and ",
          $code({}, '"text"'),
          " without remounting the ",
          $code({}, "<input>"),
          ", preserving focus and caret selection on pointer clicks.",
        ]),
        $li({}, [
          $strong({}, "Automatic Security Re-Masking: "),
          "Switching ",
          $code({}, "readOnly"),
          " to ",
          $code({}, "true"),
          " or submitting the enclosing ",
          $code({}, "<form>"),
          " automatically reverts the field back to ",
          $code({}, 'type="password"'),
          ".",
        ]),
        $li({}, [
          $strong({}, "Live Strength Warnings: "),
          "Tap into ",
          $code({}, "onInput(value, event)"),
          " or ",
          $code({}, "onChange(value)"),
          " to evaluate password strength in real time, even alongside ",
          $code({}, "seidr-form"),
          ".",
        ]),
      ]),
    ]),

    CodeBlock({
      language: "typescript",
      code: `import { createValue } from "@fimbul-works/seidr";
import { createPasswordField, PasswordField } from "@fimbul-works/seidr-ui";

// Tier 1: All-in-One with weak-password warning via onInput
const password = createValue("");
const isWeak = password.as((v) => v.length > 0 && v.length < 8);

PasswordField({
  label: "Password",
  value: password,
  autoComplete: "new-password",
  onInput: (val) => console.log("Strength check:", val.length),
  validationState: isWeak.as((w) => (w ? "invalid" : undefined)),
  errorMessage: "Password must be at least 8 characters.",
});

// Tier 2: Custom layout with createPasswordField
const pf = createPasswordField({ defaultValue: "" });
pf.Root({}, [
  pf.Label({}, "Secret"),
  pf.Control({}, [
    pf.Input({ placeholder: "Enter secret" }),
    pf.Trigger({}, [pf.Indicator({ visibleContent: "Hide", hiddenContent: "Show" })]),
  ]),
]);`,
    }),
  ]);
}, "PasswordFieldShowcase");
