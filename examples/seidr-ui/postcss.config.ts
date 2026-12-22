import fegrir from "@fimbul-works/fegrir/postcss";
import config from "./fegrir.config.ts";

const postcss: { plugins: ReturnType<typeof fegrir>[] } = {
  plugins: [fegrir({ cwd: import.meta.dirname, config, skipConfigFile: true, verbose: true })],
};

export default postcss;
