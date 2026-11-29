import { isUndef } from "@fimbul-works/hvat";
import { getAppState, setAppStateProvider } from "../app-state/get-app-state.js";
import { getSSRAppState, runWithAppState } from "../app-state/get-app-state.ssr.js";
import { clearComponentRegistry } from "../component/component-registry.js";
import { isComponent } from "../component/type-guards.js";
import type { SeidrComponent, SeidrComponentFactoryOrFunction } from "../component/types.js";
import { wrapComponent } from "../component/wrap-component.js";
import { SEIDR_COMPONENT_END_PREFIX, SEIDR_COMPONENT_START_PREFIX, SEIDR_ROOT_MARKER_PREFIX } from "../constants.js";
import { appendChild } from "../dom/append-child.js";
import { getDocument, setDocumentProvider } from "../dom/get-document.js";
import { initSSRDocument } from "../dom/get-document.ssr.js";
import { SSRScope, setSSRScope } from "./ssr-scope.js";
import type { RenderToStringResult } from "./types.js";

/**
 * Renders a component or factory function to an HTML string with hydration data capture.
 *
 * @param {SeidrComponentFactoryOrFunction} factory - Component or factory function to render
 * @param {Record<string, any>} [initialAppState] - Optional initial AppState data
 * @returns {Promise<RenderToStringResult>} Object containing HTML string and hydration data
 */
export async function renderToString(
  factory: SeidrComponentFactoryOrFunction,
  initialAppState?: Record<string, any>,
): Promise<RenderToStringResult> {
  // Keep track of previous SSR state for tests
  let prevSSR: string | undefined;
  if (process.env.VITEST) {
    prevSSR = process.env.VITEST && process.env.SEIDR_TEST_SSR;
    process.env.SEIDR_TEST_SSR = "true";
  }

  const prevAppStateProvider = getAppState;
  const prevDocumentProvider = getDocument;

  // Register SSR state provider
  setAppStateProvider(getSSRAppState);

  try {
    return await runWithAppState(async () => {
      const appState = getAppState();
      appState.onDestroy(clearComponentRegistry);
      initSSRDocument();

      const activeScope = new SSRScope(appState);
      setSSRScope(activeScope);

      try {
        const comp: SeidrComponent = isComponent(factory) ? factory : wrapComponent(factory, "Root")();

        const doc = getDocument();
        const container = doc.createElement("div");
        doc.body.appendChild(container);

        const startMarker = doc.createComment(
          `${SEIDR_COMPONENT_START_PREFIX}${SEIDR_ROOT_MARKER_PREFIX}${appState.ctxID}`,
        );
        const endMarker = doc.createComment(
          `${SEIDR_COMPONENT_END_PREFIX}${SEIDR_ROOT_MARKER_PREFIX}${appState.ctxID}`,
        );

        container.appendChild(startMarker);
        appendChild(container, comp);
        container.appendChild(endMarker);

        // Await all promises registered during SSR
        await activeScope.waitForPromises();

        // Use innerHTML to get the stringified content without the wrapping div
        const html = container.innerHTML;
        const hydrationData = activeScope.captureHydrationData();

        comp.unmount();
        container.remove();
        appState.destroy();
        activeScope.clear();

        return { html, hydrationData };
      } finally {
        setSSRScope(undefined);
      }
    }, initialAppState);
  } finally {
    setAppStateProvider(prevAppStateProvider);
    setDocumentProvider(prevDocumentProvider);

    // Restore previous SSR state for tests
    if (process.env.VITEST) {
      if (isUndef(prevSSR)) {
        delete process.env.SEIDR_TEST_SSR;
      } else {
        process.env.SEIDR_TEST_SSR = prevSSR;
      }
    }
  }
}
