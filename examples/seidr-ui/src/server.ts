import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import type { SSRRenderResult } from "@fimbul-works/seidr/ssr";
import express from "express";
import type { ViteDevServer } from "vite";

// Constants
const port = process.env.PORT || 3002;
const isProduction = process.env.NODE_ENV === "production";
const base = process.env.BASE || "/";

type RenderFn = (url: string) => Promise<SSRRenderResult>;

// Cached production assets
const templateHtml = isProduction
  ? await fs.readFile(path.resolve(import.meta.dirname, "../dist/client/index.html"), "utf-8")
  : "";

// Create http server
const app = express();
app.use(express.json());

// Add Vite or respective production middlewares
let vite: ViteDevServer | undefined;

if (!isProduction) {
  const { createServer } = await import("vite");
  vite = await createServer({
    configFile: path.resolve(import.meta.dirname, "../vite.config.ts"),
    server: { middlewareMode: true },
    appType: "custom",
    base,
  });
  app.use(vite.middlewares);
} else {
  const sirv = (await import("sirv")).default;
  app.use(base, sirv(path.resolve(import.meta.dirname, "../dist/client"), { extensions: [] }));
}

app.get(/.*/, async (req, res) => {
  try {
    let url = req.originalUrl.replace(base, "");
    if (!url.startsWith("/")) url = `/${url}`;

    // Ignore weird requests (source maps, devtools, favicon, etc)
    if (url.match(/\.(json|map|ico|png|svg)$/)) {
      res.status(404).end();
      return;
    }

    let template: string;
    let render: RenderFn;

    if (!isProduction && vite) {
      // Always read fresh template in development
      template = await fs.readFile(path.resolve(import.meta.dirname, "../index.html"), "utf-8");
      template = await vite.transformIndexHtml(url, template);
      render = (
        (await vite.ssrLoadModule(path.resolve(import.meta.dirname, "entry-server.ts"))) as { render: RenderFn }
      ).render;
    } else {
      template = templateHtml;
      const serverEntryUrl = pathToFileURL(path.resolve(import.meta.dirname, "../dist/server/entry-server.js")).href;
      render = ((await import(serverEntryUrl)) as { render: RenderFn }).render;
    }

    const rendered = await render(url);

    const html = template
      .replace("<!--app-head-->", "")
      .replace("<!--app-html-->", rendered.html ?? "")
      .replace(
        "<!--app-state-->",
        `<script>window.__SEIDR_HYDRATION_DATA__ = ${JSON.stringify(rendered.hydrationData).replace(/</g, "\\u003c")}</script>`,
      );

    res.status(200).set({ "Content-Type": "text/html" }).send(html);
  } catch (e) {
    console.error(e);
    if (e instanceof Error) {
      vite?.ssrFixStacktrace(e);
      res.status(500).end(e.stack);
      return;
    }
    res.status(500).end(String(e));
  }
});

// Start http server
app.listen(port, () =>
  console.log(`Seidr UI SSR Showcase started at http://127.0.0.1:${port} (${process.env.NODE_ENV ?? "development"})`),
);
