import { seidrConfig } from "@repo/vitest-config/seidr";
import { defineConfig, mergeConfig } from "vitest/config";

export default mergeConfig(
  seidrConfig,
  defineConfig({
    test: {
      environment: "jsdom",
      setupFiles: ["../seidr/src/test-setup/setup.ts", "./src/test-setup/index.ts", "vi-axe/extend-expect"],
    },
  }),
);
