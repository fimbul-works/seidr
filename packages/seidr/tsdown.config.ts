import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["src/index.ts", "src/index.ssr.ts", "src/elements/index.ts", "src/test-setup/index.ts"],
  format: ["esm", "cjs"],
  unbundle: true,
  dts: true,
  target: "esnext",
  minify: false,
  clean: true,
  copy: [
    {
      from: "src/client.d.ts",
      to: "dist/",
    },
  ],
  inputOptions: {
    experimental: {
      attachDebugInfo: "none",
    },
  },
});
