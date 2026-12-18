import type { FegrirConfig } from "@fimbul-works/fegrir/config";

const config: FegrirConfig = {
  colors: {
    canvas: {
      bgLight: "#f9f8fc",
      fgLight: "#252538",
      bgDark: "#213",
      fgDark: "#ededed",
    },
    accent: {
      light: "#6677bb",
      fgLight: "#ffffff",
      dark: "#6677bb",
      fgDark: "#ffffff",
    },
  },
  primitives: {
    radiusControl: "0",
    radiusCard: "0",
  },
  include: {
    utilities: {
      extras: true,
    },
  },
  prefix: "seidr",
  optimize: {
    flattenVars: "light-dark",
    colorFormat: "hex",
    preserveVars: ["--seidr-gradient-canvas", "--seidr-gradient-vignette"],
  },
};

export default config;
