import { isFn, isUndef } from "@fimbul-works/hvat";
import {
  createValue,
  type DerivedValue,
  getDocument,
  isServer,
  mergeValues,
  onUnmounted,
  type Value,
} from "@fimbul-works/seidr";

export type ColorMode = "light" | "dark" | "system";

export interface UseColorModeOptions {
  /** The initial color mode. Defaults to 'system'. */
  initialValue?: ColorMode;

  /** Attribute to set on `document.documentElement` (e.g. 'data-theme'). If not set, toggles 'light'/'dark' classes. */
  attribute?: string;

  /** Storage key to read/write to localStorage. Defaults to 'seidr-color-mode'. Set to null to disable storage. */
  storageKey?: string | null;
}

export interface UseColorModeResult {
  /** The configured color mode: 'light', 'dark', or 'system'. */
  mode: Value<ColorMode>;

  /** The actual active theme: 'light' or 'dark'. */
  resolvedMode: DerivedValue<"light" | "dark">;
}

const DEFAULT_STORAGE_KEY = "seidr-color-mode";

/**
 * Manages light, dark, and system color mode preferences.
 * Updates the `class` or `data-theme` attribute on `document.documentElement`.
 */
export function useColorMode(options: UseColorModeOptions = {}): UseColorModeResult {
  const storageKey = !isUndef(options.storageKey) ? options.storageKey : DEFAULT_STORAGE_KEY;

  const getStoredMode = (): ColorMode | null => {
    if (isServer() || !storageKey) {
      return null;
    }
    try {
      const stored = window.localStorage.getItem(storageKey);
      if (stored === "light" || stored === "dark" || stored === "system") {
        return stored;
      }
    } catch {
      // Ignore storage access errors
    }
    return null;
  };

  const getSystemTheme = (): "light" | "dark" =>
    !isServer() && window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";

  const initial = getStoredMode() ?? options.initialValue ?? "system";
  const mode = createValue<ColorMode>(initial, { hydrate: false });
  const systemTheme = createValue<"light" | "dark">(getSystemTheme(), { hydrate: false });
  const resolvedMode = mergeValues<"light" | "dark">(
    () => {
      const currentMode = mode();
      return currentMode === "system" ? systemTheme() : currentMode;
    },
    { parents: [mode, systemTheme] },
  );

  if (isServer()) {
    return {
      mode,
      resolvedMode,
    };
  }

  const applyTheme = (theme: "light" | "dark") => {
    const root = getDocument().documentElement;
    if (root) {
      if (options.attribute) {
        root.setAttribute(options.attribute, theme);
      } else {
        root.classList.remove("light", "dark");
        root.classList.add(theme);
      }
    }
  };

  const persistMode = (currentMode: ColorMode) => {
    if (!storageKey) {
      return;
    }
    try {
      window.localStorage.setItem(storageKey, currentMode);
    } catch {
      // Ignore storage access errors
    }
  };

  if (window.matchMedia) {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleMediaChange = (event: MediaQueryListEvent) => {
      systemTheme(event.matches ? "dark" : "light");
    };

    if (isFn(mediaQuery.addEventListener)) {
      mediaQuery.addEventListener("change", handleMediaChange);
      onUnmounted(() => mediaQuery.removeEventListener("change", handleMediaChange));
    } else if (isFn(mediaQuery.addListener)) {
      mediaQuery.addListener(handleMediaChange);
      onUnmounted(() => mediaQuery.removeListener(handleMediaChange));
    }
  }

  resolvedMode.bind(applyTheme);
  mode.bind(persistMode);

  return {
    mode,
    resolvedMode,
  };
}
