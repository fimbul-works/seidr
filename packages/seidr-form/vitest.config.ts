import { seidrConfig } from "@repo/vitest-config/seidr";
import { defineProject, mergeConfig } from "vitest/config";

export default mergeConfig(
  seidrConfig,
  defineProject({
    test: {
      setupFiles: ["../seidr/src/test-setup/setup.ts", "./src/test-setup.ts"],
    },
  }),
);
