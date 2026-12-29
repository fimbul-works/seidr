import { resolve } from "node:path";
import { seidrVitePlugin } from "@fimbul-works/seidr-build-tools/vite";
import { defineConfig, type UserConfig } from "vite";
import postcss from "./postcss.config.ts";

const isDev = process.env.NODE_ENV !== "production";

export default defineConfig({
  css: { postcss },
  publicDir: resolve(import.meta.dirname, "../../public"),
  plugins: [seidrVitePlugin({ disableSSR: true })],
  server: {
    port: 3000,
    open: "/index.html",
  },
  esbuild: {
    drop: isDev ? [] : ["console", "debugger"],
  },
} as UserConfig);
