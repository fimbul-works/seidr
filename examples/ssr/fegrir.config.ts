import { DEFAULT_CONFIG, type FegrirConfig, mergeConfig } from "@fimbul-works/fegrir/config";
import baseConfig from "@fimbul-works/seidr-style/config";

const config: FegrirConfig = {
  prune: {
    content: ["index.html", "src/**/*.ts", "blog-content/**/*.md"],
  },
};

export default mergeConfig(config, mergeConfig(baseConfig, DEFAULT_CONFIG));
