import { readdir, rm, stat } from "node:fs/promises";
import { resolve } from "node:path";
import { mergeConfig } from "@fimbul-works/fegrir/config";
import fegrir from "@fimbul-works/fegrir/postcss";
import { seidrVitePlugin } from "@fimbul-works/seidr-build-tools/vite";
import { build, type UserConfig } from "vite";
import spaConfig from "./fegrir.config.ts";

const isDev = process.env.NODE_ENV !== "production";

const rootDir = import.meta.dirname;
const outDir = resolve(rootDir, "dist");

console.log("Cleaning output directory:", outDir);
await rm(outDir, { recursive: true, force: true });

// Discover all subdirectories containing an index.html
const entries = await readdir(rootDir, { withFileTypes: true });
const exampleDirs: string[] = [];

for (const entry of entries) {
  if (entry.isDirectory() && !["dist", "build", "node_modules", "public"].includes(entry.name)) {
    try {
      const htmlPath = resolve(rootDir, entry.name, "index.html");
      const htmlStat = await stat(htmlPath);
      if (htmlStat.isFile()) {
        exampleDirs.push(entry.name);
      }
    } catch {
      // Not an example directory
    }
  }
}

console.log(`Discovered ${exampleDirs.length} example apps:`, exampleDirs.join(", "));

// Plugin to preserve /particles.js and /theme-toggle.js in HTML
// without Vite bundling them into the individual SPA entry chunks
const isolateParticlesPlugin = {
  name: "isolate-particles",
  transformIndexHtml: {
    order: "pre" as const,
    handler(html: string) {
      return html
        .replace(
          /<script[^>]*src=["']\/particles\.js["'][^>]*><\/script>/g,
          "<!-- PARTICLES_SCRIPT_PLACEHOLDER -->",
        )
        .replace(
          /<script[^>]*src=["']\/theme-toggle\.js["'][^>]*><\/script>/g,
          "<!-- THEME_TOGGLE_SCRIPT_PLACEHOLDER -->",
        );
    },
  },
};

const restoreParticlesPlugin = {
  name: "restore-particles",
  transformIndexHtml: {
    order: "post" as const,
    handler(html: string) {
      return html
        .replace(
          "<!-- PARTICLES_SCRIPT_PLACEHOLDER -->",
          '<script type="module" src="/particles.js"></script>',
        )
        .replace(
          "<!-- THEME_TOGGLE_SCRIPT_PLACEHOLDER -->",
          '<script type="module" src="/theme-toggle.js"></script>',
        );
    },
  },
};

const createPostcss = (content: string[], includeForm: boolean): NonNullable<UserConfig["css"]>["postcss"] =>
  ({
    plugins: [
      fegrir({
        cwd: rootDir,
        config: mergeConfig(
          {
            include: { components: { form: includeForm } },
            prune: { content },
          },
          spaConfig,
        ),
        skipConfigFile: true,
        verbose: true,
      }),
    ],
  }) as NonNullable<UserConfig["css"]>["postcss"];

// Build each example app individually as an isolated standalone SPA
for (const app of exampleDirs) {
  console.log(`\nBuilding standalone SPA: ${app}...`);
  await build({
    configFile: false,
    root: rootDir,
    publicDir: resolve(rootDir, "../../public"),
    css: {
      postcss: createPostcss([`${app}/**/*.html`, `${app}/**/*.ts`, "!**/*.test.ts"], app === "todo-mvc"),
    },
    plugins: [seidrVitePlugin({ disableSSR: true }), isolateParticlesPlugin, restoreParticlesPlugin],
    build: {
      outDir,
      emptyOutDir: false,
      minify: isDev ? false : "esbuild",
      cssMinify: !isDev,
      sourcemap: isDev ? "hidden" : false,
      target: "chrome120",
      modulePreload: { polyfill: false },
      rollupOptions: {
        input: resolve(rootDir, app, "index.html"),
        output: {
          format: "es",
          entryFileNames: `assets/${app}.js`,
          chunkFileNames: `assets/${app}-[name]-[hash].js`,
          assetFileNames: `assets/${app}-[name]-[hash][extname]`,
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
  });
}

// Build the root landing index.html page and copy public assets
console.log("\nBuilding root index page...");
await build({
  configFile: false,
  root: rootDir,
  publicDir: resolve(rootDir, "../../public"),
  css: {
    postcss: createPostcss(["index.html"], false),
  },
  plugins: [seidrVitePlugin({ disableSSR: true }), isolateParticlesPlugin, restoreParticlesPlugin],
  build: {
    outDir,
    emptyOutDir: false,
    minify: isDev ? false : "esbuild",
    cssMinify: !isDev,
    sourcemap: isDev ? "hidden" : false,
    target: "chrome120",
    modulePreload: { polyfill: false },
    rollupOptions: {
      input: resolve(rootDir, "index.html"),
      output: {
        entryFileNames: "assets/[name]-[hash].js",
        assetFileNames: "assets/[name]-[hash][extname]",
      },
      treeshake: true,
      external: ["node:fs", "node:path", "node:async_hooks"],
    },
  },
  esbuild: {
    drop: ["console", "debugger"],
  },
});

console.log("\nAll example SPAs built successfully into:", outDir);
