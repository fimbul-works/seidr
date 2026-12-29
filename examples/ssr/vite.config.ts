import { resolve } from "node:path";
import { seidrVitePlugin } from "@fimbul-works/seidr-build-tools/vite";
import { defineConfig } from "vite";
import postcss from "./postcss.config.ts";

const isDev = process.env.NODE_ENV !== "production";

export default defineConfig(({ isSsrBuild }) => ({
  css: { postcss },
  publicDir: isSsrBuild ? false : resolve(import.meta.dirname, "../../public"),
  plugins: [seidrVitePlugin({ baseURL: "https://fimbul.works" })],
  ssr: {
    noExternal: ["@fimbul-works/seidr", "@fimbul-works/seidr-router", "@fimbul-works/seidr-ui"],
  },
  build: isSsrBuild
    ? {
        outDir: "dist/server",
        target: "node24",
        minify: false,
      }
    : {
        outDir: "dist/client",
        emptyOutDir: true,
        sourcemap: isDev ? "inline" : false,
        modulePreload: { polyfill: false },
        minify: isDev ? false : "esbuild",
        target: "esnext",
        rollupOptions: {
          input: {
            "blog-client": resolve(import.meta.dirname, "index.html"),
          },
          output: {
            format: "es",
            entryFileNames: "assets/[name].js",
            assetFileNames: "assets/[name]-[hash][extname]",
            codeSplitting: false,
            comments: false,
          },
          treeshake: true,
          external: ["node:fs", "node:path", "node:async_hooks"],
        },
      },
  esbuild: {
    drop: isDev ? [] : ["console", "debugger"],
  },
}));
