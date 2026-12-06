import { renderToString, type SSRRenderResult } from "@fimbul-works/seidr/ssr";
import { DATA_KEY_ROUTER } from "@fimbul-works/seidr-router";
import { App } from "./app.js";

export function render(url: string): Promise<SSRRenderResult> {
  return renderToString(App, { [DATA_KEY_ROUTER]: url });
}
