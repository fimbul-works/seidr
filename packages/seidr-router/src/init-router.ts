import { isNullish, isNum, isObj, isStr } from "@fimbul-works/hvat";
import {
  createValue,
  DATA_KEY_CURRENT_URL,
  getAppState,
  isClient,
  isValue,
  registerNavigationHandler,
  SEIDR_BASE_URL,
  SeidrError,
  type Value,
} from "@fimbul-works/seidr";
import { browserRouter } from "./browser-router.js";
import { DATA_KEY_ROUTER, NO_HYDRATE } from "./constants.js";
import type { PopstateListener, RouterState, RouterTreeNode } from "./types.js";

/**
 * Initialize the router state.
 *
 * @param {string | URL | Location} [initialUrl] - Initial URL for the router (default: current window location pathname or "/")
 * @param {string} [base] - Base URL for resolving relative URLs, default `SEIDR_BASE_URL`
 */
export const initRouter = (
  initialUrl?: string | URL | Location,
  base: string = isClient() && window.location.href !== "about:blank" ? window.location.href : SEIDR_BASE_URL,
) => {
  /**
   * Normalize the initial URL input to a URL object.
   * @param {string | URL | Location} url
   * @returns {URL} Normalized URL object
   * @throws {SeidrError} If the input URL is invalid
   */
  const getUrlObject = (url: string | URL | Location): URL => {
    if (url instanceof URL) {
      return url;
    }

    if (isStr(url)) {
      return new URL(url, base);
    }

    if (isClient() && url instanceof Location) {
      return new URL(url.href, base);
    }

    throw new SeidrError("Invalid URL provided to initRouter");
  };

  const appState = getAppState();
  const existing = appState.getData<string | RouterState>(DATA_KEY_ROUTER);

  // Check if router has already been initialized
  if (isObj<RouterState>(existing) && existing.tree instanceof Map && isValue(existing.url)) {
    if (!isNullish(initialUrl)) {
      existing.url(getUrlObject(initialUrl));
    }
    return;
  }

  // Use URL from AppState if no explicit initialUrl was passed
  if (isNullish(initialUrl) && isStr(existing)) {
    initialUrl = existing;
  }

  // Fallback to default if not provided
  if (isNullish(initialUrl)) {
    initialUrl = isClient() && window.location.href !== "about:blank" ? window.location.href : "/";
  }

  let url = appState.getData<Value<URL>>(DATA_KEY_CURRENT_URL);
  if (url) {
    url(getUrlObject(initialUrl));
  } else {
    url = createValue<URL>(getUrlObject(initialUrl), { id: DATA_KEY_CURRENT_URL, ...NO_HYDRATE });
    appState.setData(DATA_KEY_CURRENT_URL, url);
  }
  const popstateListeners = new Set<PopstateListener>();

  // Define event handlers for URL changes
  const popstate = () => url(new URL(window.location.href, base));

  // Setup event listeners for client-side navigation
  if (isClient()) {
    window.addEventListener("popstate", popstate);
  }

  // Observe URL changes and notify listeners
  url.watch((newUrl) => popstateListeners.forEach((fn) => fn(newUrl.pathname + newUrl.search)));

  // Define data strategy for hydration
  if (!process.env.SEIDR_DISABLE_SSR) {
    appState.defineDataStrategy<string, string>(
      DATA_KEY_ROUTER,
      // Capture function: store current URL and other serializable state
      () => (url().origin !== SEIDR_BASE_URL ? url().href : url().pathname + url().search + url().hash),
      // Restore function: restore URL from captured data
      (urlStr: string) => url(new URL(urlStr, base)),
    );
  }

  // Store state in AppState
  appState.setData<RouterState>(DATA_KEY_ROUTER, {
    url,
    tree: new Map<number, RouterTreeNode>(),
    parentMap: new Map<number, RouterTreeNode | null>(),
    popstateListeners,
  });

  // Register navigation handler
  registerNavigationHandler((target, options) => {
    if (isNum(target)) {
      if (isClient()) {
        window.history.go(target);
      }
      return true;
    }

    const currentUrl = url();
    let nextUrl: URL;
    try {
      nextUrl = target instanceof URL ? target : new URL(String(target), currentUrl.href);
    } catch {
      return false;
    }

    if (nextUrl.origin !== currentUrl.origin) {
      return false;
    }

    url(nextUrl);

    if (isClient()) {
      if (nextUrl.href !== currentUrl.href) {
        window.history[options?.replace ? "replaceState" : "pushState"](options?.state ?? {}, "", nextUrl.href);
      }
    }

    return true;
  });

  // Eagerly initialize the browser router singleton
  browserRouter();

  // If client-side URL does not match SSR, replace client-side address (same-origin only)
  if (isClient()) {
    const targetUrl = url();
    if (targetUrl.origin === window.location.origin && targetUrl.href !== window.location.href) {
      window.history.replaceState({}, "", targetUrl.href);
    }
  }
};
