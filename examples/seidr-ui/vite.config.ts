import { resolve } from "node:path";
import { seidrVitePlugin } from "@fimbul-works/seidr-build-tools/vite";
import { defineConfig, type UserConfig } from "vite";
import postcss from "./postcss.config.ts";

const isDev = process.env.NODE_ENV !== "production";

export default defineConfig(({ isSsrBuild }) => {
  const ssrBuild = Boolean(isSsrBuild);

  return {
    css: { postcss },
    publicDir: ssrBuild ? false : resolve(import.meta.dirname, "../../public"),
    plugins: [seidrVitePlugin({ baseURL: "https://fimbul.works" })],
    ssr: {
      external: ["@fimbul-works/seidr", "@fimbul-works/seidr-router", "@fimbul-works/seidr-ui"],
    },
    build: {
      outDir: ssrBuild ? "dist/server" : "dist/client",
      emptyOutDir: true,
      sourcemap: isDev ? "inline" : false,
      modulePreload: { polyfill: false },
      minify: isDev || ssrBuild ? false : "esbuild",
      target: "esnext",
      rollupOptions: ssrBuild
        ? {
            output: {
              entryFileNames: "entry-server.js",
            },
          }
        : {
            input: {
              "seidr-ui": resolve(import.meta.dirname, "index.html"),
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
    server: {
      port: 3002,
    },
  } as UserConfig;
});
