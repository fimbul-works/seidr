import { createComponent } from "@fimbul-works/seidr";
import { $button, $span } from "@fimbul-works/seidr/html";
import { useColorMode } from "@fimbul-works/seidr-ui";

/**
 * Color mode toggle button in the top-right corner.
 */
export const ThemeToggle = createComponent(() => {
  const { mode, resolvedMode } = useColorMode({ attribute: "data-theme" });

  const toggle = () => {
    mode(resolvedMode() === "dark" ? "light" : "dark");
  };

  return $button(
    {
      type: "button",
      className: "theme-toggle",
      ariaLabel: resolvedMode.as((theme) => `Switch to ${theme === "dark" ? "light" : "dark"} mode`),
      title: resolvedMode.as((theme) => `Switch to ${theme === "dark" ? "light" : "dark"} mode`),
      onclick: toggle,
    },
    [
      $span({ className: "theme-toggle-sun", ariaHidden: "true" }, "☀️"),
      $span({ className: "theme-toggle-moon", ariaHidden: "true" }, "🌙"),
    ],
  );
}, "ThemeToggle");
