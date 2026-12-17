import type { FegrirConfig } from "@fimbul-works/fegrir/config";

const config: FegrirConfig = {
  colors: {
    canvas: {
      bgLight: "#213",
      fgLight: "#ededed",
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
};

export default config;
