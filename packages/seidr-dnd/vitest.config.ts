import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@fimbul-works/seidr": resolve(import.meta.dirname, "../seidr/src/index.ts"),
    },
  },
  test: {
    name: "seidr-dnd",
    environment: "jsdom",
    include: ["src/**/*.test.ts"],
  },
});
