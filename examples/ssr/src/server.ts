import fs from "node:fs/promises";
import path from "node:path";
import express from "express";
import type { ViteDevServer } from "vite";
import { setupApiRoutes } from "./routes/api.js";

// Constants
const port = process.env.PORT || 4000;
const isProduction = process.env.NODE_ENV === "production";
const base = process.env.BASE || "/";

// Cached production assets
const productionEntry = new URL("../dist/server/entry-server.js", import.meta.url).href;
const templateHtml = isProduction
  ? await fs.readFile(path.resolve(import.meta.dirname, "../dist/client/index.html"), "utf-8")
  : "";

// Create http server
const app = express();
app.use(express.json());

// Setup API routes
setupApiRoutes(app);

// Add Vite or respective production middlewares
let vite: ViteDevServer;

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

    // Missing static assets should not fall through to the HTML renderer.
    if (url.match(/\.(json|map|ico|png|svg|js|css)$/)) {
      res.status(404).end();
      return;
    }

    let template: string;
    let render: (url: string) => any;

    if (!isProduction) {
      // Always read fresh template in development
      template = await fs.readFile(path.resolve(import.meta.dirname, "../index.html"), "utf-8");
      template = await vite.transformIndexHtml(url, template);
      render = (await vite.ssrLoadModule(path.resolve(import.meta.dirname, "entry-server.ts"))).render;
    } else {
      template = templateHtml;
      render = (await import(productionEntry)).render;
    }

    const rendered = await render(url);

    const html = template
      .replace(`<!--app-head-->`, rendered.head ?? "")
      .replace(`<!--app-html-->`, rendered.html ?? "")
      .replace(
        "<!--app-state-->",
        `<script>window.__SEIDR_HYDRATION_DATA__ = ${JSON.stringify(rendered.hydrationData)}</script>`,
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
  console.log(`Seidr Blog SSR Example started at http://127.0.0.1:${port} (${process.env.NODE_ENV ?? "development"})`),
);
