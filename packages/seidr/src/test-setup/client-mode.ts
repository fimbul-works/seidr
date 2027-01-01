import { setAppStateProvider } from "../app-state/get-app-state.js";
import { DATA_KEY_IS_SSR } from "../constants.js";
import { defaultClientDocument, setDocumentProvider } from "../dom/get-document.js";
import { setRegisterValueForSSR } from "../observable/register-value-for-ssr.js";
import { registerValueForSSR } from "../ssr/register-value-for-ssr.js";
import type { CleanupFunction } from "../types.js";
import { isClient } from "../util/environment/is-client.js";
import { clearTestAppState, getAppState } from "./app-state.js";
import type { TestEnvironmentState } from "./types.js";

/**
 * Enables client-side rendering mode for tests.
 * Performs all necessary global registrations.
 *
 * @returns A cleanup function to restore the previous state.
 */
export function enableClientMode(): CleanupFunction {
  const currentState: TestEnvironmentState = {
    seidrSSR: process.env.SEIDR_SSR,
    window: global.window,
  };
  const prevDisableSSR = process.env.SEIDR_DISABLE_SSR;

  clearTestAppState();
  getAppState().deleteData(DATA_KEY_IS_SSR);

  delete process.env.SEIDR_SSR;
  delete process.env.SEIDR_DISABLE_SSR;

  // Perform necessary registrations
  setRegisterValueForSSR(registerValueForSSR);
  setAppStateProvider(getAppState);
  setDocumentProvider(defaultClientDocument);

  if (!isClient()) {
    global.window = currentState.window || {};
  }

  return () => {
    if (prevDisableSSR !== undefined) process.env.SEIDR_DISABLE_SSR = prevDisableSSR;
    else delete process.env.SEIDR_DISABLE_SSR;

    if (currentState.seidrSSR !== undefined) process.env.SEIDR_SSR = currentState.seidrSSR;
    else delete process.env.SEIDR_SSR;

    if (currentState.window !== undefined) global.window = currentState.window;
  };
}
