import { hydrate } from "@fimbul-works/seidr";
import type { HydrationData } from "@fimbul-works/seidr/ssr";
import { App } from "./app.js";

declare global {
  interface Window {
    __SEIDR_HYDRATION_DATA__?: HydrationData;
  }
}

const hydrationData = window.__SEIDR_HYDRATION_DATA__ as HydrationData;

const appEl = document.body;
hydrate(App, appEl, hydrationData);
