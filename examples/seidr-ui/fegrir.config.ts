import { DEFAULT_CONFIG, defineConfig, mergeConfig } from "@fimbul-works/fegrir/config";

const config = defineConfig({
  colors: {
    canvas: {
      bgLight: "#f8fafc",
      fgLight: "#0f172a",
      bgDark: "#0b0f19",
      fgDark: "#f3f4f6",
    },
    accent: {
      light: "#4f46e5",
      fgLight: "#ffffff",
      dark: "#6366f1",
      fgDark: "#ffffff",
    },
  },
  typography: {
    fontSans: '"Outfit", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    fontMono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
  },
  primitives: {
    radiusControl: "0.375rem",
    radiusCard: "1rem",
  },
  include: {
    layout: {
      container: false,
    },
    components: {
      table: false,
      accordion: false,
      progress: false,
    },
    icons: false,
    utilities: {
      extras: true,
    },
  },
  prune: {
    content: ["index.html", "src/**/*.ts"],
    layers: ["utilities", "theme"],
    remove: [
      '@layer components [role="group"]',
      '@layer components [role="alert"]:not(small, span)',
      '@layer components [role="status"]:not(small, span, output)',
      '@layer components [type="checkbox"][role="switch"]',
      '@layer components button[role="switch"]',
      "@layer components article",
      "@layer components dialog",
    ],
  },
  optimize: {
    pruneVars: true,
    collapseVars: true,
    collapseColors: true,
    flattenVars: "light-dark",
    colorFormat: "hex",
  },
});

export default mergeConfig(config, DEFAULT_CONFIG);
