import { DEFAULT_CONFIG, defineConfig, mergeConfig } from "@fimbul-works/fegrir/config";
// Use a relative import so Vite watches and reloads the shared config.
import baseConfig from "../../packages/seidr-style/fegrir.config.ts";

const config = defineConfig({
  include: {
    components: {
      form: false,
      table: false,
      accordion: false,
      dialog: false,
      progress: false,
      status: false,
    },
    icons: false,
  },
  prune: {
    content: ["index.html", "src/**/*.ts", "blog-content/**/*.md"],
  },
});

export default mergeConfig(config, mergeConfig(baseConfig, DEFAULT_CONFIG));
