import { seidrRolldownPlugin } from "@fimbul-works/seidr-build-tools/rolldown";
import { defineConfig } from "tsdown";
import { commonConfig } from "../../tsdown.common.js";

export default defineConfig([
  {
    entry: {
      "form.ssr": "src/index.ts",
      "form-ui.ssr": "src/ui/index.ts",
    },
    ...commonConfig,
    plugins: [seidrRolldownPlugin({ disableSSR: false, target: "browser" })],
  },
  {
    entry: {
      "form.core": "src/index.ts",
      "form-ui.core": "src/ui/index.ts",
    },
    ...commonConfig,
    plugins: [seidrRolldownPlugin({ disableSSR: true, target: "browser" })],
  },
]);
